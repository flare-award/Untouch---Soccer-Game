import * as THREE from 'three';
import { canSlide, canTacklePossession, KICKOFF_COUNTDOWN_SECONDS, MATCH_DURATION_SECONDS, getMatchOutcome, hasEarlyWinner, shotSpeed, SLIDE_COOLDOWN_SECONDS, SLIDE_DURATION_SECONDS, SLIDE_STAMINA_COST } from './rules.js';
import { ReplayBuffer, sampleReplayFrames } from './replayBuffer.js';
import { formatCareerRecord, getCareerProgress, getMatchXpReward, recordCareerMatch, sanitizeCareer } from './career.js';
import { chooseKeeperDistributionTarget, getKeeperSaveReach, isKeeperSaveWindow, keeperLevelForDifficulty, predictKeeperIntercept, shouldKeeperCatch } from './keeperRules.js';
import characterCatalog from '../assets/data/characters.json';
import botBalance from '../assets/data/balance/bots.json';
import { chooseBotAction, chooseDefensiveChaser, choosePassTarget, chooseShotTargetX, getTeamProgress, shouldBotTackle } from './botBrain.js';
import { nextControlledPlayer } from './teamControl.js';
import { getCharacterAbilityTuning, getUnlockedCharacters } from './characterProgression.js';
import { transferPossession } from './possession.js';
import { aggregateTeamStats } from './matchStats.js';
import { assignBinding, CONTROL_LABELS, DEFAULT_BINDINGS, DEFAULT_SETTINGS, formatBinding, sanitizeSettings } from './settings.js';
import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/latin-500.css';
import '@fontsource/inter/latin-600.css';
import '@fontsource/inter/latin-700.css';
import '@fontsource/barlow-condensed/latin-500.css';
import '@fontsource/barlow-condensed/latin-600.css';
import '@fontsource/barlow-condensed/latin-700.css';
import '@fontsource/barlow-condensed/latin-800.css';
import '@fontsource/barlow-condensed/latin-900.css';
import './style.css';

const canvas = document.querySelector('#game');
const app = document.querySelector('#app');
const $ = (selector) => document.querySelector(selector);
const clock = new THREE.Clock();
const scene = new THREE.Scene();
scene.background = new THREE.Color('#102329');
scene.fog = new THREE.Fog('#102329', 38, 92);
const camera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, .1, 180);
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.7));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;

const FIELD = { width: 44, length: 68, halfW: 22, halfL: 34 };
const characterCatalogEntries=characterCatalog.characters;
const characterStorageKey='blue-lock.player-character.v1';
function readSavedCharacterId(){try{return localStorage.getItem(characterStorageKey);}catch{return null;}}
function saveCharacterId(id){try{localStorage.setItem(characterStorageKey,id);}catch{/* Selection still works for this session when storage is unavailable. */}}
const careerStorageKey='blue-lock.local-career.v1';
function loadCareer(){try{return sanitizeCareer(JSON.parse(localStorage.getItem(careerStorageKey)||'null'));}catch{return sanitizeCareer(null);}}
let career=loadCareer();
let availableCharacters=getUnlockedCharacters(characterCatalogEntries,getCareerProgress(career).level);
function saveCareer(){try{localStorage.setItem(careerStorageKey,JSON.stringify(career));}catch{/* Match play remains available when local storage is unavailable. */}}
function renderCareerRank(){const progress=getCareerProgress(career);$('#career-rank').textContent=`EGOIST LV ${progress.level} · ${progress.levelXp}/${progress.xpToNextLevel} XP`;$('#main-career-rank').textContent=`EGOIST LEVEL ${progress.level}`;$('#main-career-xp').textContent=`${progress.levelXp} / ${progress.xpToNextLevel} XP`;$('#main-career-xp-fill').style.width=`${(progress.progress*100).toFixed(1)}%`; }
const settingsStorageKey='blue-lock.settings.v1';
function loadGameSettings(){try{return sanitizeSettings(JSON.parse(localStorage.getItem(settingsStorageKey)||'null'));}catch{return sanitizeSettings(DEFAULT_SETTINGS);}}
let gameSettings=loadGameSettings(),remappingAction=null;camera.fov=gameSettings.fieldOfView;camera.updateProjectionMatrix();
function saveGameSettings(){try{localStorage.setItem(settingsStorageKey,JSON.stringify(gameSettings));}catch{/* Settings continue to work for the current session if storage is blocked. */}}
const selectedAtBoot=availableCharacters.find(entry=>entry.id===readSavedCharacterId())||availableCharacters[0];
const COLORS = { cyan: 0x51ddd4, red: 0xf05d68, ball: 0xf4f0dc };
const mats = {};
function material(color, roughness = .8, extra = {}) { return new THREE.MeshStandardMaterial({ color, roughness, ...extra }); }
const stadium = new THREE.Group(); scene.add(stadium);
const turf = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), material('#182923'));
turf.rotation.x = -Math.PI / 2; turf.position.y = -.14; turf.receiveShadow = true; stadium.add(turf);
const field = new THREE.Mesh(new THREE.PlaneGeometry(FIELD.width, FIELD.length), material('#2b5b45', .95));
field.rotation.x = -Math.PI / 2; field.position.y = -.08; field.receiveShadow = true; scene.add(field);
// Alternate turf panels, marking paint, and simple goal frames are original, lightweight procedural geometry.
for (let i = 0; i < 10; i++) {
  const stripe = new THREE.Mesh(new THREE.PlaneGeometry(FIELD.width, FIELD.length / 10), material(i % 2 ? '#2c5e47' : '#315f48', 1));
  stripe.rotation.x = -Math.PI / 2; stripe.position.set(0, -.06 + i * .0003, -FIELD.halfL + FIELD.length / 20 + i * FIELD.length / 10); scene.add(stripe);
}
const lineMat = new THREE.MeshBasicMaterial({ color: '#c9e1d5', transparent: true, opacity: .62 });
function line(x1, z1, x2, z2, width = .09) {
  const dx=x2-x1,dz=z2-z1,length=Math.hypot(dx,dz);
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(length,.018,width), lineMat);
  mesh.rotation.y=Math.atan2(dx,dz);mesh.position.set((x1+x2)/2,.024,(z1+z2)/2);scene.add(mesh);return mesh;
}
line(-FIELD.halfW, -FIELD.halfL, FIELD.halfW, -FIELD.halfL); line(-FIELD.halfW, FIELD.halfL, FIELD.halfW, FIELD.halfL);
line(-FIELD.halfW, -FIELD.halfL, -FIELD.halfW, FIELD.halfL); line(FIELD.halfW, -FIELD.halfL, FIELD.halfW, FIELD.halfL);
line(-FIELD.halfW, 0, FIELD.halfW, 0);
const circle = new THREE.Mesh(new THREE.RingGeometry(5.95, 6.04, 64), lineMat); circle.rotation.x = -Math.PI/2; circle.position.y = .02; scene.add(circle);
const centerSpot = new THREE.Mesh(new THREE.CircleGeometry(.17, 20), lineMat); centerSpot.rotation.x = -Math.PI/2; centerSpot.position.y=.025; scene.add(centerSpot);
function addBox(x,z,w,d,opacity=.65){const m=new THREE.Mesh(new THREE.PlaneGeometry(w,d),new THREE.MeshBasicMaterial({color:'#c9e1d5',transparent:true,opacity,side:THREE.DoubleSide}));m.rotation.x=-Math.PI/2;m.position.set(x,.018,z);scene.add(m);}
for (const side of [-1,1]) {
  const goalZ = side * (FIELD.halfL + .45), goalGroup = new THREE.Group();
  const goalMat = new THREE.MeshStandardMaterial({color: side < 0 ? '#f17078' : '#73ebe0', emissive: side < 0 ? '#31090e' : '#092c2a', roughness:.38});
  const postGeo = new THREE.CylinderGeometry(.12,.12,.12,12);
  for (const [x,y,z,rot] of [[-4.1,1.45,goalZ,0],[4.1,1.45,goalZ,0], [0,2.9,goalZ,Math.PI/2]]) {
    const post = new THREE.Mesh(postGeo,goalMat); post.position.set(x,y,z); post.rotation.z=rot; post.castShadow=true; goalGroup.add(post);
  }
  const back = new THREE.Mesh(new THREE.PlaneGeometry(8.2,2.9),new THREE.MeshBasicMaterial({color:side<0?'#f17078':'#73ebe0',wireframe:true,transparent:true,opacity:.24})); back.position.set(0,1.45,goalZ+side*1.6); goalGroup.add(back);
  scene.add(goalGroup);
  // Penalty area and six-yard box painted as outlines.
  for (const [w,d,z] of [[21,11,side*(FIELD.halfL-5.5)],[10,4.2,side*(FIELD.halfL-2.1)]]) {
    line(-w/2,z-d/2,w/2,z-d/2); line(-w/2,z+d/2,w/2,z+d/2); line(-w/2,z-d/2,-w/2,z+d/2); line(w/2,z-d/2,w/2,z+d/2);
  }
  addBox(0,side*(FIELD.halfL+4),8.2,.1,.28);
}
// Sparse stadium lights and distant dark stands create a readable arena silhouette.
const standMat = material('#101a20', .9);
for (const side of [-1,1]) {
  const stand = new THREE.Mesh(new THREE.BoxGeometry(65,7,5),standMat); stand.position.set(0,2.8,side*41); stand.receiveShadow=true; scene.add(stand);
  const rows = new THREE.Group();
  for(let i=0;i<22;i++){
    const row = new THREE.Mesh(new THREE.BoxGeometry(2.5,.25,2.5),material(i%3===0?'#34434a':'#26363c',1));
    row.position.set(-26+i*2.5,6+(i%2)*.25,side*39); rows.add(row);
  }
  scene.add(rows);
}
scene.add(new THREE.HemisphereLight('#b7dcdf','#18201b',2.05));
const key = new THREE.DirectionalLight('#fff2dd',3.2); key.position.set(-20,32,12); key.castShadow=true; key.shadow.mapSize.set(1024,1024); key.shadow.camera.left=-45; key.shadow.camera.right=45; key.shadow.camera.top=55; key.shadow.camera.bottom=-55; scene.add(key);
const rimLight = new THREE.DirectionalLight('#70d9d4',1.2); rimLight.position.set(22,15,-18); scene.add(rimLight);
for(const x of [-23,23]) for(const z of [-31,0,31]) {const l=new THREE.PointLight('#b6fffa',22,30,2);l.position.set(x,9,z);scene.add(l);}

function createPlayer(name, color, isUser = false, team = 'home', number = 9, hairColor = null) {
  const root = new THREE.Group(); root.position.y=0; scene.add(root);
  const body = new THREE.Group(); root.add(body);
  const jersey = material(color, .66, {emissive:color,emissiveIntensity:isUser?.08:.025});
  const dark = material(team==='home'?'#18262d':'#271b21',.88);
  const skin = material('#d9a982',.86);
  const shirt = new THREE.Mesh(new THREE.CapsuleGeometry(.47,.72,4,8),jersey); shirt.position.y=1.17; shirt.castShadow=true; body.add(shirt);
  const shorts = new THREE.Mesh(new THREE.CapsuleGeometry(.39,.23,3,8),dark); shorts.position.y=.63; shorts.castShadow=true; body.add(shorts);
  const head = new THREE.Mesh(new THREE.SphereGeometry(.28,14,12),skin); head.position.y=1.95; head.castShadow=true; body.add(head);
  const hairMat=material(hairColor|| (isUser?'#28384f':'#19212b'),.8);
  const hair = new THREE.Mesh(new THREE.SphereGeometry(.29,12,10,0,Math.PI*2,0,Math.PI*.48),hairMat); hair.position.y=2.07; hair.castShadow=true; body.add(hair);
  const sockMat = material('#d8e4e1',.7);
  for(const x of [-.21,.21]) {const leg=new THREE.Mesh(new THREE.CapsuleGeometry(.13,.49,3,7),sockMat);leg.position.set(x,.29,0);leg.castShadow=true;body.add(leg);const boot=new THREE.Mesh(new THREE.BoxGeometry(.19,.13,.34),dark);boot.position.set(x,.08,-.08);body.add(boot);}
  const numberMesh = new THREE.Mesh(new THREE.PlaneGeometry(.27,.29),new THREE.MeshBasicMaterial({color:'#f1ffff',transparent:true,opacity:.88})); numberMesh.position.set(0,1.33,.476);body.add(numberMesh);
  const ring = new THREE.Mesh(new THREE.RingGeometry(.56,.62,28),new THREE.MeshBasicMaterial({color:isUser?COLORS.cyan:team==='home'?COLORS.cyan:COLORS.red,transparent:true,opacity:isUser?.78:.35,side:THREE.DoubleSide})); ring.rotation.x=-Math.PI/2;ring.position.y=.035;root.add(ring);
  const player={name,root,body,isUser,team,number,jerseyMaterial:jersey,hairMaterial:hairMat,velocity:new THREE.Vector3(), stamina:100, hasBall:false, cooldowns:{R:0,T:0,F:0,G:0,slide:0}, effects:{vision:0,burst:0,curve:0,control:0},effectStrength:{vision:1,burst:1,curve:1,control:1}, kickTimer:0, target:new THREE.Vector3(),ring,phase:Math.random()*5,aiDecisionTimer:0,matchStats:{goals:0,shots:0,passes:0,touches:0,tackles:0,saves:0}};
  return player;
}
let player=createPlayer(selectedAtBoot.name,Number.parseInt(selectedAtBoot.appearance.jersey.slice(1),16),true,'home',11,selectedAtBoot.appearance.hair);player.characterId=selectedAtBoot.id;player.stats=selectedAtBoot.stats;player.version=selectedAtBoot.version;player.role=selectedAtBoot.role;player.root.position.set(0,0,12);
const teammates=availableCharacters.filter(entry=>entry.id!==selectedAtBoot.id).map((entry,index)=>{const actor=createPlayer(entry.name,Number.parseInt(entry.appearance.jersey.slice(1),16),false,'home',index===0?8:9,entry.appearance.hair);actor.characterId=entry.id;actor.stats=entry.stats;actor.version=entry.version;actor.role=entry.role;actor.root.position.set(index===0?-7:7,0,index===0?4:3);return actor;});
const opponents=[createPlayer('Rin Itoshi',0xa43a49,false,'away',10),createPlayer('Seishiro Nagi',0x9c454c,false,'away',7),createPlayer('Shoei Barou',0x87333d,false,'away',9)];
opponents[0].root.position.set(-4,0,-10); opponents[1].root.position.set(4,0,-13); opponents[2].root.position.set(0,0,-19);
const userSquad=[player,...teammates];
const players=[...userSquad,...opponents];
const goalKeeper=createPlayer('Away Keeper',0xe8b85b,false,'away',1);goalKeeper.isKeeper=true;goalKeeper.root.position.set(0,0,-32.15);goalKeeper.root.rotation.y=Math.PI;goalKeeper.ring.material.color.setHex(0xe8b85b);goalKeeper.ring.material.opacity=.8;
const homeKeeper=createPlayer('Blue Lock Keeper',0x55dcd3,false,'home',1);homeKeeper.isKeeper=true;homeKeeper.root.position.set(0,0,32.15);homeKeeper.root.rotation.y=0;homeKeeper.ring.material.color.setHex(0x55dcd3);homeKeeper.ring.material.opacity=.8;
players.push(goalKeeper,homeKeeper);
const keeperLevels=[null,{label:'EASY',thinkInterval:.24,moveSpeed:3.2,reach:1.05},{label:'NORMAL',thinkInterval:.14,moveSpeed:4.2,reach:1.35},{label:'HARD',thinkInterval:.09,moveSpeed:5.1,reach:1.55}];
let keeperLevel=0,botDifficultyIndex=1;
const currentBotDifficulty=()=>botBalance.difficulties[botDifficultyIndex];
const activeKeeperLevel=()=>state.training?keeperLevel:keeperLevelForDifficulty(botDifficultyIndex);

const ballGroup=new THREE.Group();scene.add(ballGroup);
const ballMesh=new THREE.Mesh(new THREE.SphereGeometry(.39,24,20),material('#f5f2e8',.44));ballMesh.castShadow=true;ballMesh.receiveShadow=true;ballGroup.add(ballMesh);
const ballLines=new THREE.Mesh(new THREE.IcosahedronGeometry(.393,1),new THREE.MeshBasicMaterial({color:'#263840',wireframe:true,transparent:true,opacity:.27}));ballGroup.add(ballLines);
const ball={position:new THREE.Vector3(0,.4,0),velocity:new THREE.Vector3(),spin:0,owner:null,lastTouch:null};
function setBallOwner(nextOwner){ball.owner=transferPossession(ball.owner,nextOwner);}
const effectGroup=new THREE.Group();scene.add(effectGroup);
const visionAura=new THREE.Mesh(new THREE.RingGeometry(3.8,4,60),new THREE.MeshBasicMaterial({color:COLORS.cyan,transparent:true,opacity:.6,side:THREE.DoubleSide}));visionAura.rotation.x=-Math.PI/2;visionAura.position.y=.06;visionAura.visible=false;scene.add(visionAura);
const visionPaths=opponents.map(()=>{const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.BufferAttribute(new Float32Array(6),3));const path=new THREE.Line(geometry,new THREE.LineBasicMaterial({color:COLORS.cyan,transparent:true,opacity:.55}));path.visible=false;scene.add(path);return path;});
const beamMat=new THREE.MeshBasicMaterial({color:COLORS.cyan,transparent:true,opacity:.25});
const trajectory=new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(),new THREE.Vector3(0,0,1)]),beamMat);scene.add(trajectory);trajectory.visible=false;

const REPLAY_SAMPLE_INTERVAL=.1;
const replayRecorder=new ReplayBuffer(REPLAY_SAMPLE_INTERVAL,151);
const state={score:[0,0],time:MATCH_DURATION_SECONDS,training:false,paused:true,finished:false,careerRecorded:false,phase:'kickoff',phaseTimer:KICKOFF_COUNTDOWN_SECONDS,overtime:false,matchEndedByGoal:false,goalScorer:null,goalTeam:0,replayFrames:[],replaySampleAccumulator:0,replayTime:0,replayActor:null,charging:false,charge:0,passCharging:false,passStart:0,mouseDX:0,curveInput:0,yaw:0,cameraMode:3,cameraPitch:.19,mouseLocked:false,touches:0,matchStats:{shots:0},toastTimer:0,animationTime:0,tableVisible:false,tableRefresh:0,settingsOpen:false,freeLookYaw:0,freeLookPitch:0};
let selectedCharacter=selectedAtBoot,characterPickerReturnToMenu=false,settingsReturnToMainMenu=false;
const keys=new Set();
const cameraTarget=new THREE.Vector3();
function toast(message){const el=$('#toast');el.textContent=message;el.classList.add('show');state.toastTimer=2.2;}
const characterAttributes=[['SPEED','speed'],['ACCEL','acceleration'],['STAMINA','stamina'],['SHOT','shooting'],['PASS','passing'],['DRIBBLE','dribbling'],['CONTROL','ballControl'],['DEFENSE','defense'],['JUMP','jump']];
function characterStatMarkup(entry,keys){return keys.map(([label,key])=>`<div class="character-stat"><span>${label}<b>${entry.stats[key]}</b></span><i><b style="width:${entry.stats[key]}%"></b></i></div>`).join('');}
function renderCharacterOptions(){const list=$('#character-options');list.innerHTML=characterCatalogEntries.map(entry=>{const unlocked=availableCharacters.some(item=>item.id===entry.id);const requiredLevel=entry.unlock?.available?1:entry.unlock?.level;return `<button class="character-option${entry.id===selectedCharacter.id?' selected':''}${unlocked?'':' locked'}" data-character-id="${entry.id}" style="--character-accent:${entry.appearance.jersey}"${unlocked?'':' disabled'}><span class="character-option-head"><i class="character-monogram">${entry.name.split(' ').map(part=>part[0]).join('')}</i><em class="character-rating">${entry.overall}</em></span><strong>${entry.name.toUpperCase()}</strong><small>${entry.version.toUpperCase()} · ${entry.role.toUpperCase()}</small><em class="character-unlock">${unlocked?'AVAILABLE':`UNLOCK AT LEVEL ${requiredLevel}`}</em><span class="character-stats">${characterStatMarkup(entry,[['SPEED','speed'],['SHOT','shooting'],['DRIBBLE','dribbling']])}</span></button>`;}).join('');list.querySelectorAll('.character-option:not(:disabled)').forEach(button=>button.addEventListener('click',()=>{const entry=availableCharacters.find(item=>item.id===button.dataset.characterId);if(entry)applyCharacter(entry);}));const progress=getCareerProgress(career);$('#character-intro').textContent=`Choose your match profile. EGOIST LEVEL ${progress.level} · reach the level shown on a locked card to unlock it.`;updateCharacterDetail(selectedCharacter);}
function updateCharacterDetail(entry){const kit=entry.abilities.map(ability=>`<span><b>${ability.key} · ${ability.name}</b><small>${ability.cooldownSeconds??'—'}S COOLDOWN · ${ability.durationSeconds??'—'}S ACTIVE · ${Math.round((ability.strengthMultiplier??1)*100)}% EFFECT</small></span>`).join('');$('#character-detail').innerHTML=`<strong>${entry.name.toUpperCase()} · ${entry.version.toUpperCase()} · ${entry.arc.toUpperCase()}</strong><span>${entry.description} This is an original gameplay balance profile, not a canon rating. Ability effect intensity changes burst speed, shot curve, first-touch control, or vision-assisted pickup radius.</span><div class="character-stats character-stat-sheet">${characterStatMarkup(entry,characterAttributes)}</div>${kit?`<div class="character-kit">${kit}</div>`:''}`;}
function applyCharacter(entry,persist=true){selectedCharacter=entry;player.characterId=entry.id;player.name=entry.name;player.role=entry.role;player.version=entry.version;player.stats=entry.stats;player.jerseyMaterial.color.set(entry.appearance.jersey);player.jerseyMaterial.emissive.set(entry.appearance.jersey);player.hairMaterial.color.set(entry.appearance.hair);$('#player-name').textContent=entry.name.toUpperCase();$('#player-role').textContent=`${entry.role.toUpperCase()} · ${entry.version.toUpperCase()}`;$('#player-portrait').textContent=entry.name.split(' ').map(part=>part[0]).join('');if(persist)saveCharacterId(entry.id);document.querySelectorAll('.character-option').forEach(button=>button.classList.toggle('selected',button.dataset.characterId===entry.id));updateCharacterDetail(entry);}
function switchControlledPlayer(){if(state.charging||state.passCharging){toast('RELEASE THE BALL ACTION BEFORE SWITCHING');return;}const next=nextControlledPlayer(player,userSquad);if(!next)return;player.isUser=false;player.ring.material.opacity=.35;player=next;player.isUser=true;player.ring.material.opacity=.78;state.yaw=player.root.rotation.y;$('#player-name').textContent=player.name.toUpperCase();$('#player-role').textContent=`${player.role.toUpperCase()} · ${player.version.toUpperCase()}`;$('#player-portrait').textContent=player.name.split(' ').map(part=>part[0]).join('');toast(`CONTROL · ${player.name.toUpperCase()}`);}
function openCharacterPicker(fromMainMenu=false){if(state.paused&&!fromMainMenu)return;characterPickerReturnToMenu=fromMainMenu;state.paused=true;keys.clear();cancelChargedActions();if(document.pointerLockElement)document.exitPointerLock();if(fromMainMenu)$('#main-menu').classList.add('hidden');renderCharacterOptions();$('#character-back').textContent=fromMainMenu?'BACK TO MAIN MENU':'BACK TO MATCH';$('#character-select-overlay').classList.remove('hidden');}
function closeCharacterPicker(){if($('#character-select-overlay').classList.contains('hidden'))return;$('#character-select-overlay').classList.add('hidden');if(characterPickerReturnToMenu){$('#main-menu').classList.remove('hidden');state.paused=true;}else state.paused=false;characterPickerReturnToMenu=false;}
const bindingGroups=[['MOVEMENT',['moveForward','moveLeft','moveBackward','moveRight','sprint']],['ACTIONS',['jump','dash','slide','shoot','pass','pop']],['CAMERA & TEAM',['freeLook','scoreboard','pause','camera','switchPlayer']],['ABILITIES',['abilityR','abilityT','abilityF','abilityG']]];
function renderControlHints(){const container=$('#control-hints');const hints=[[['moveForward','moveLeft','moveBackward','moveRight'],'MOVE'],[['shoot'],'SHOOT'],[['pass'],'PASS / DRIBBLE'],[['sprint'],'SPRINT'],[['jump'],'JUMP'],[['slide'],'SLIDE'],[['dash'],'DASH'],[['pop'],'POP BALL'],[['switchPlayer'],'SWITCH'],[['camera'],'CAMERA']];container.replaceChildren();for(const [actions,label] of hints){const item=document.createElement('span');for(const action of actions){const key=document.createElement('kbd');key.textContent=formatBinding(gameSettings.bindings[action]);item.append(key);}item.append(document.createTextNode(label));container.append(item);}for(const key of ['R','T','F','G'])document.querySelector(`.ability[data-ability="${key}"] kbd`).textContent=formatBinding(gameSettings.bindings[`ability${key}`]);$('#pause-hint').textContent=`${formatBinding(gameSettings.bindings.pause)} TO PAUSE`;}
function renderBindings(){const list=$('#binding-list');list.innerHTML=bindingGroups.map(([title,actions])=>`<section class="binding-group"><h3>${title}</h3>${actions.map(action=>`<div class="binding-row"><span>${CONTROL_LABELS[action]}</span><button class="binding-button${remappingAction===action?' waiting':''}" data-action="${action}">${remappingAction===action?'PRESS KEY…':formatBinding(gameSettings.bindings[action])}</button></div>`).join('')}</section>`).join('');list.querySelectorAll('.binding-button').forEach(button=>button.addEventListener('click',()=>{remappingAction=button.dataset.action;renderBindings();}));}
function renderSettings(){renderBindings();$('#sensitivity-setting').value=gameSettings.sensitivity;$('#sensitivity-value').textContent=`${gameSettings.sensitivity.toFixed(2)}×`;$(`#invert-y-setting`).checked=gameSettings.invertY;$('#fov-setting').value=gameSettings.fieldOfView;$('#fov-value').textContent=`${gameSettings.fieldOfView}°`;}
function applyBinding(action,code){const result=assignBinding(gameSettings.bindings,action,code);if(!result.ok){const name=result.conflictingAction?CONTROL_LABELS[result.conflictingAction]:'another action';toast(result.reason==='mouse-not-allowed'?'MOUSE BUTTONS ONLY FOR SHOOT/PASS':`BINDING CONFLICT · ${name.toUpperCase()}`);renderBindings();return false;}gameSettings.bindings=result.bindings;remappingAction=null;keys.clear();saveGameSettings();renderBindings();renderControlHints();toast(`${CONTROL_LABELS[action].toUpperCase()} · ${formatBinding(code)}`);return true;}
function openSettings(fromMainMenu=false){settingsReturnToMainMenu=fromMainMenu;state.settingsOpen=true;state.paused=true;keys.clear();cancelChargedActions();remappingAction=null;$('#overlay').classList.add('hidden');if(fromMainMenu)$('#main-menu').classList.add('hidden');$('#settings-overlay').classList.remove('hidden');$('#settings-back').textContent=fromMainMenu?'BACK TO MAIN MENU':'BACK TO PAUSE MENU';if(document.pointerLockElement)document.exitPointerLock();renderSettings();}
function closeSettings(){if(!state.settingsOpen)return;remappingAction=null;state.settingsOpen=false;$('#settings-overlay').classList.add('hidden');if(settingsReturnToMainMenu)$('#main-menu').classList.remove('hidden');else $('#overlay').classList.remove('hidden');$('#settings-back').textContent='BACK TO PAUSE MENU';state.paused=true;settingsReturnToMainMenu=false;renderBindings();}
function setSettingsTab(tab){document.querySelectorAll('.settings-tab').forEach(button=>button.classList.toggle('active',button.dataset.settingsTab===tab));$('#settings-game').classList.toggle('hidden',tab!=='game');$('#settings-controls').classList.toggle('hidden',tab!=='controls');}
function cancelChargedActions(){state.charging=false;state.passCharging=false;$('#power-wrap').classList.remove('visible');trajectory.visible=false;}
function setOverlay(show,title='PAUSED',copy='Take a breath. The match is waiting.'){$('#overlay').classList.toggle('hidden',!show);$('#modal-title').textContent=title;$('#modal-copy').textContent=copy;state.paused=show;if(show){keys.clear();cancelChargedActions();if(!state.finished){$('#result-summary').classList.add('hidden');$('#resume-button').textContent='RESUME MATCH';$('#restart-button').hidden=false;}if(document.pointerLockElement)document.exitPointerLock();}}
function resetBall(){ball.position.set(0,.42,0);ball.velocity.set(0,0,0);ball.spin=0;setBallOwner(null);ball.lastTouch=null;ballMesh.rotation.set(0,0,0);ballLines.rotation.set(0,0,0);ballGroup.position.copy(ball.position);players.forEach(p=>p.hasBall=false);}
function resetKickoff(){resetBall();state.yaw=player.team==='home'?0:Math.PI;player.root.position.set(0,0,12);const reserves=userSquad.filter(actor=>actor!==player);reserves[0]?.root.position.set(-7,0,5);reserves[1]?.root.position.set(7,0,4);opponents[0].root.position.set(-4,0,-10);opponents[1].root.position.set(4,0,-13);opponents[2].root.position.set(0,0,-19);players.forEach(p=>{p.velocity.set(0,0,0);p.root.position.y=0;p.root.rotation.y=p.team==='home'?0:Math.PI;p.root.userData.vy=0;p.root.userData.sliding=0;p.root.userData.tackleCooldown=0;p.body.position.y=0;p.body.rotation.set(0,0,0);});goalKeeper.root.position.set(0,0,-32.15);homeKeeper.root.position.set(0,0,32.15);for(const keeper of [goalKeeper,homeKeeper]){keeper.root.userData.keeperThinkTimer=0;keeper.root.userData.keeperSaveCooldown=0;keeper.root.userData.keeperDiveTimer=0;keeper.root.userData.keeperHoldTimer=0;}}
function showKickoffPresentation(initial=false){$('#kickoff-caption').textContent=initial?'PRE-MATCH · LOCAL 3v3':'NEXT PLAY · LOCAL 3v3';$('#kickoff-home-players').textContent=userSquad.map(actor=>actor.name).join(' · ');$('#kickoff-away-players').textContent=opponents.map(actor=>actor.name).join(' · ');$('#kickoff-countdown').textContent=String(Math.max(1,Math.ceil(state.phaseTimer)));$('#kickoff-banner').hidden=false;}
function updateScoreboard(){$('#home-score').textContent=state.score[0];$('#away-score').textContent=state.score[1];}
function resetMatchStats(){for(const p of players)p.matchStats={goals:0,shots:0,passes:0,touches:0,tackles:0,saves:0};}
function renderMatchTable(){const formatName=(name)=>name.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');const row=(p)=>`<div class="table-player-row${p.isUser?' you':''}"><span class="table-player-name"><strong>${formatName(p.name)}</strong><small>${p.isUser?`YOU · ${formatName(p.version)}`:`${p.team==='home'?'TEAM Z':'LOCAL AI'} · BOT`}</small></span><span>${p.matchStats.goals}</span><span>${p.matchStats.shots}</span><span>${p.matchStats.passes}</span><span>${p.matchStats.touches}</span><span>${p.matchStats.tackles}</span><span>—</span></div>`;const keeperRow=(keeper,label)=>`<div class="table-player-row keeper"><span class="table-player-name"><strong>${formatName(keeper.name)}</strong><small>${label} · GOALKEEPER</small></span><span>—</span><span>—</span><span>—</span><span>—</span><span>—</span><span>${keeper.matchStats.saves}</span></div>`;
  $('#table-home-score').textContent=state.score[0];$('#table-away-score').textContent=state.score[1];$('#table-away-label').textContent=`RIVALS · ${currentBotDifficulty().label}`;$('#table-home-players').innerHTML=[...players.filter(p=>p.team==='home'&&!p.isKeeper).map(row),keeperRow(homeKeeper,'TEAM Z')].join('');$('#table-away-players').innerHTML=[...players.filter(p=>p.team==='away'&&!p.isKeeper).map(row),keeperRow(goalKeeper,'LOCAL AI')].join('');
  $('#table-clock').textContent=state.overtime?'GOLDEN GOAL':state.phase==='kickoff'?`KICKOFF ${Math.max(1,Math.ceil(state.phaseTimer))}`:`${String(Math.floor(state.time/60)).padStart(2,'0')}:${String(Math.floor(state.time%60)).padStart(2,'0')}`;
}
function showMatchTable(visible){const table=$('#match-table');table.classList.toggle('hidden',!visible);table.setAttribute('aria-hidden',String(!visible));state.tableVisible=visible;if(visible)renderMatchTable();}
function goal(team){
  if(state.training||state.finished||state.phase!=='playing')return;
  state.score[team]++;updateScoreboard();state.goalTeam=team;state.goalScorer=ball.lastTouch||player;state.goalScorer.matchStats.goals++;state.replayActor=state.goalScorer;state.matchEndedByGoal=hasEarlyWinner(state.score[0],state.score[1])||state.overtime;
  state.replayFrames=replayRecorder.toArray();setBallOwner(null);players.forEach(p=>p.hasBall=false);state.charging=false;state.passCharging=false;$('#power-wrap').classList.remove('visible');trajectory.visible=false;state.phase='celebration';state.phaseTimer=8;state.replayTime=0;
  $('#goal-banner').hidden=false;$('#goal-kicker').innerHTML='GOAL · REPLAY IN <b id="celebration-countdown">8</b>';$('#goal-scorer').textContent=state.goalScorer.name.toUpperCase();$('#goal-detail').textContent=`${state.goalTeam===0?'BLUE LOCK':'RIVALS'} · ${state.score[0]} — ${state.score[1]}`;
  $('#replay-banner').hidden=true;toast(`${state.goalScorer.name.toUpperCase()}  ·  GOAL`);
}
function captureReplayFrame(){return {players:players.map(p=>[p.root.position.x,p.root.position.y,p.root.position.z,p.root.rotation.y,p.body.position.y,p.body.rotation.z,...p.body.children.flatMap(child=>[child.rotation.x,child.rotation.y,child.rotation.z])]),ball:[ball.position.x,ball.position.y,ball.position.z,ballMesh.rotation.x,ballMesh.rotation.z]};}
function recordReplay(dt){if(state.phase!=='playing')return;state.replaySampleAccumulator+=dt;while(state.replaySampleAccumulator>=REPLAY_SAMPLE_INTERVAL){state.replaySampleAccumulator-=REPLAY_SAMPLE_INTERVAL;replayRecorder.push(captureReplayFrame());}}
function applyReplayFrame(progress){const sample=sampleReplayFrames(state.replayFrames,progress,REPLAY_SAMPLE_INTERVAL);if(!sample)return;const {from,to,alpha}=sample;
  players.forEach((p,i)=>{for(let axis=0;axis<3;axis++)p.root.position.setComponent(axis,THREE.MathUtils.lerp(from.players[i][axis],to.players[i][axis],alpha));p.root.rotation.y=THREE.MathUtils.lerp(from.players[i][3],to.players[i][3],alpha);p.body.position.y=THREE.MathUtils.lerp(from.players[i][4],to.players[i][4],alpha);p.body.rotation.z=THREE.MathUtils.lerp(from.players[i][5],to.players[i][5],alpha);p.body.children.forEach((child,childIndex)=>{const offset=6+childIndex*3;child.rotation.set(THREE.MathUtils.lerp(from.players[i][offset],to.players[i][offset],alpha),THREE.MathUtils.lerp(from.players[i][offset+1],to.players[i][offset+1],alpha),THREE.MathUtils.lerp(from.players[i][offset+2],to.players[i][offset+2],alpha));});});
  for(let axis=0;axis<3;axis++)ball.position.setComponent(axis,THREE.MathUtils.lerp(from.ball[axis],to.ball[axis],alpha));ballMesh.rotation.x=THREE.MathUtils.lerp(from.ball[3],to.ball[3],alpha);ballMesh.rotation.z=THREE.MathUtils.lerp(from.ball[4],to.ball[4],alpha);ballGroup.position.copy(ball.position);
}
function beginGoalReplay(){if(state.replayFrames.length<2)state.replayFrames=[captureReplayFrame(),captureReplayFrame()];state.phase='replay';state.replayTime=0;$('#goal-banner').hidden=true;$('#replay-banner').hidden=false;toast('GOAL REPLAY · LAST 15 SECONDS');}
function showMatchResult(reason){let matchXpEarned=0;if(!state.careerRecorded){matchXpEarned=getMatchXpReward(state.score[0],state.score[1]);career=recordCareerMatch(career,state.score[0],state.score[1]);saveCareer();availableCharacters=getUnlockedCharacters(characterCatalogEntries,getCareerProgress(career).level);state.careerRecorded=true;renderCareerRank();}const careerProgress=getCareerProgress(career);const teamStats=aggregateTeamStats(userSquad,homeKeeper);const outcome=getMatchOutcome(state.score[0],state.score[1]);const title=outcome==='home'?'EGOIST VICTORY':outcome==='away'?'MATCH DEFEAT':'MATCH DRAW';const summary=$('#result-summary');setOverlay(true,title,reason);$('#resume-button').textContent='PLAY AGAIN';$('#restart-button').hidden=true;summary.innerHTML=`<div class="result-score"><span>BLUE LOCK</span><strong>${state.score[0]} <i>—</i> ${state.score[1]}</strong><span>LOCAL AI</span></div><div class="result-method">${reason}</div><div class="career-record"><span>LOCAL CAREER · THIS PC</span><strong>${formatCareerRecord(career)}</strong></div><div class="career-progress"><div><strong>EGOIST LEVEL ${careerProgress.level}</strong><span>+${matchXpEarned} XP · ${careerProgress.levelXp}/${careerProgress.xpToNextLevel} TO NEXT</span></div><i><b style="width:${(careerProgress.progress*100).toFixed(1)}%"></b></i></div><div class="result-player"><strong id="result-player-name"></strong><span>CONTROLLED PLAYER</span></div><div class="result-stats"><div><strong>${teamStats.goals}</strong><span>TEAM GOALS</span></div><div><strong>${teamStats.shots}</strong><span>SHOTS</span></div><div><strong>${teamStats.passes}</strong><span>PASSES</span></div><div><strong>${teamStats.tackles}</strong><span>TACKLES</span></div><div><strong>${teamStats.touches}</strong><span>TOUCHES</span></div><div><strong>${teamStats.saves}</strong><span>KEEPER SAVES</span></div></div>`;$('#result-player-name').textContent=player.name.toUpperCase();summary.classList.remove('hidden');}
function finishGoalSequence(){
  $('#goal-banner').hidden=true;$('#replay-banner').hidden=true;
  if(state.matchEndedByGoal){state.finished=true;state.phase='ended';showMatchResult(state.overtime?'GOLDEN GOAL · MATCH OVER':'FOUR-GOAL LEAD · MATCH OVER');return;}
  resetKickoff();replayRecorder.clear();state.replayFrames=[];state.replaySampleAccumulator=0;state.phase='kickoff';state.phaseTimer=KICKOFF_COUNTDOWN_SECONDS;showKickoffPresentation();toast('KICK OFF · 3');
}
function updateMatchFlow(dt){
  if(state.phase==='celebration'){state.phaseTimer-=dt;$('#celebration-countdown').textContent=Math.max(0,Math.ceil(state.phaseTimer));if(state.goalScorer){state.goalScorer.body.rotation.z=Math.sin(state.animationTime*5)*.12;state.goalScorer.root.rotation.y+=dt*.3;}if(state.phaseTimer<=0)beginGoalReplay();}
  else if(state.phase==='replay'){state.replayTime+=dt;applyReplayFrame(state.replayTime);const duration=Math.max(REPLAY_SAMPLE_INTERVAL,(state.replayFrames.length-1)*REPLAY_SAMPLE_INTERVAL);if(state.replayTime>=duration)finishGoalSequence();}
  else if(state.phase==='kickoff'){state.phaseTimer-=dt;$('#kickoff-countdown').textContent=String(Math.max(1,Math.ceil(state.phaseTimer)));if(state.phaseTimer<=0){state.phase='playing';state.phaseTimer=0;state.yaw=0;$('#kickoff-banner').hidden=true;toast('PLAY');}}
}

function nearestOpponent(point){let best=null,dist=Infinity;for(const p of players){if(p===player||p.team===player.team)continue;const d=p.root.position.distanceTo(point);if(d<dist){best=p;dist=d;}}return {player:best,distance:dist};}
function popBall(height=4.2,speed=3.2){const distance=ball.position.distanceTo(player.root.position);if(ball.owner!==player&&distance>2.25){toast('GET CLOSE TO THE BALL');return;}setBallOwner(null);const dir=new THREE.Vector3(Math.sin(state.yaw),0,-Math.cos(state.yaw));ball.position.copy(player.root.position).addScaledVector(dir,1);ball.position.y=.55;ball.velocity.copy(dir.multiplyScalar(speed)).setY(height);ball.lastTouch=player;state.touches++;player.matchStats.touches++;toast('BALL POP-UP');}
function performDribble(){if(ball.owner!==player){toast('GET CLOSE TO THE BALL');return;}const dir=new THREE.Vector3(Math.sin(state.yaw),0,-Math.cos(state.yaw));const side=new THREE.Vector3(dir.z,0,-dir.x);let move=dir.clone();if(keys.has(gameSettings.bindings.moveLeft))move.addScaledVector(side,-.65);if(keys.has(gameSettings.bindings.moveRight))move.addScaledVector(side,.65);if(keys.has(gameSettings.bindings.moveBackward))move.addScaledVector(dir,-.7);move.normalize();setBallOwner(null);ball.lastTouch=player;ball.position.copy(player.root.position).addScaledVector(move,.98);ball.position.y=.45;ball.velocity.copy(move.multiplyScalar(5.3*(player.stats.dribbling/70))).add(player.velocity.clone().multiplyScalar(.24));ball.velocity.y=.35;state.touches++;player.matchStats.touches++;toast('QUICK TOUCH');}
function shoot(power,pass=false){if(ball.owner!==player){if(ball.position.distanceTo(player.root.position)>2.25){toast('GET CLOSE TO THE BALL');return;}setBallOwner(player);}const dir=new THREE.Vector3(Math.sin(state.yaw),0,-Math.cos(state.yaw));let strength=shotSpeed(power,pass,pass?player.stats.passing/73:player.stats.shooting/74);const aim=dir.clone();const forwardToGoal=Math.max(0,-dir.z);aim.y=pass?.04:Math.min(.27,.055+forwardToGoal*.17+power*.07);aim.normalize();
  const near=nearestOpponent(player.root.position);let sideCurve=player.effects.curve>0?state.curveInput:0;
  if(pass){const target=choosePassTarget({passer:player.root.position,teammates:userSquad.filter(candidate=>candidate!==player),opponents:players.filter(candidate=>candidate.team!==player.team&&!candidate.isKeeper),attackDirection:player.team==='home'?-1:1});if(target){const passDir=target.root.position.clone().addScaledVector(target.velocity,.32).sub(player.root.position);passDir.y=0;if(passDir.length()>1)aim.set(passDir.normalize().x,.07,passDir.normalize().z).normalize();}}
  if(!pass&&state.curveInput===0&&near.distance<10)sideCurve=Math.sign(player.root.position.x-near.player.root.position.x)*.35;
  const launchDirection=pass?new THREE.Vector3(aim.x,0,aim.z).normalize():dir;
  if(ball.owner===player)setBallOwner(null);ball.position.copy(player.root.position).addScaledVector(launchDirection,.9);ball.position.y=.8;
  ball.velocity.copy(aim.multiplyScalar(strength)).add(player.velocity.clone().multiplyScalar(.25));ball.spin=pass?0:THREE.MathUtils.clamp(sideCurve,-1,1)*(3+power*6)*player.effectStrength.curve;ball.lastTouch=player;
  player.kickTimer=.35;state.touches++;player.matchStats.touches++;if(pass)player.matchStats.passes++;else{state.matchStats.shots++;player.matchStats.shots++;}state.curveInput=0;player.effects.curve=0;player.effectStrength.curve=1;toast(pass?'PASS RELEASED':power>.72?'POWER SHOT':'STRIKE');}
function activateAbility(key){if(player.cooldowns[key]>0)return;
  const baseConfig={R:{cooldown:14,duration:5,label:'FIELD VISION'},T:{cooldown:9,duration:1.1,label:'BURST STEP'},F:{cooldown:11,duration:8,label:'CURVE DRIVE'},G:{cooldown:12,duration:4,label:'FIRST TOUCH'}}[key];if(!baseConfig)return;const tuning=getCharacterAbilityTuning(player.characterId,key,characterCatalogEntries);const config={...baseConfig,cooldown:tuning.cooldownSeconds??baseConfig.cooldown,duration:tuning.durationSeconds??baseConfig.duration,strength:tuning.strengthMultiplier??1};
  if(key==='R'){player.effects.vision=config.duration;player.effectStrength.vision=config.strength;player.cooldowns[key]=config.cooldown;toast('FIELD VISION · PLAY REVEALED');}
  if(key==='T'){if(player.stamina<16){toast('NOT ENOUGH STAMINA');return;}player.stamina-=16;player.effects.burst=config.duration;player.effectStrength.burst=config.strength;player.cooldowns[key]=config.cooldown;const d=new THREE.Vector3(Math.sin(state.yaw),0,-Math.cos(state.yaw));player.velocity.addScaledVector(d,10*config.strength);toast('BURST STEP');}
  if(key==='F'){player.effects.curve=config.duration;player.effectStrength.curve=config.strength;player.cooldowns[key]=config.cooldown;state.curveInput=0;toast('CURVE DRIVE · NEXT SHOT BENDS');}
  if(key==='G'){player.effects.control=config.duration;player.effectStrength.control=config.strength;player.cooldowns[key]=config.cooldown;toast('FIRST TOUCH · CONTROL ENHANCED');}
}
function jump(dash=false){if(player.root.position.y>.03)return;const cost=dash?24:10;if(player.stamina<cost){toast('NOT ENOUGH STAMINA');return;}player.stamina-=cost;player.root.userData.vy=(dash?7.3:6.5)*Math.sqrt(player.stats.jump/68);if(dash){player.velocity.add(new THREE.Vector3(Math.sin(state.yaw),0,-Math.cos(state.yaw)).multiplyScalar(5.2));toast('FORWARD LEAP');}}
function slide(){if(!canSlide({verticalPosition:player.root.position.y,stamina:player.stamina,cooldown:player.cooldowns.slide})){if(player.cooldowns.slide>0)toast('SLIDE RECOVERING');return;}player.stamina-=SLIDE_STAMINA_COST;player.cooldowns.slide=SLIDE_COOLDOWN_SECONDS;const dir=new THREE.Vector3(Math.sin(state.yaw),0,-Math.cos(state.yaw));player.velocity.addScaledVector(dir,7.3*(player.stats.defense/58));player.root.userData.sliding=SLIDE_DURATION_SECONDS;if(ball.position.distanceTo(player.root.position)<2.1&&canTacklePossession(player.team,ball.owner?.team)){setBallOwner(null);ball.velocity.addScaledVector(dir,8);ball.velocity.y=.6;ball.lastTouch=player;player.matchStats.tackles++;toast('SLIDE TACKLE');}else toast('SLIDE');}

function onKeyDown(e){
  if(remappingAction){e.preventDefault();if(e.code==='Escape'){remappingAction=null;renderBindings();toast('KEY REMAP CANCELLED');}else applyBinding(remappingAction,e.code);return;}
  if(!state.settingsOpen&&(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code)||Object.values(gameSettings.bindings).includes(e.code)))e.preventDefault();
  if(e.code==='Escape'){showMatchTable(false);if(state.settingsOpen){closeSettings();return;}if(!$('#character-select-overlay').classList.contains('hidden')){closeCharacterPicker();return;}if(!$('#main-menu').classList.contains('hidden'))return;if(state.finished){setOverlay(true,$('#modal-title').textContent,$('#modal-copy').textContent);return;}if(state.paused){setOverlay(false);return;}if(e.code!==gameSettings.bindings.pause)return;}
  if(!$('#main-menu').classList.contains('hidden')||state.settingsOpen)return;
  if(e.code===gameSettings.bindings.pause){if(state.finished)setOverlay(true,$('#modal-title').textContent,$('#modal-copy').textContent);else setOverlay(!state.paused,'PAUSED','Take a breath. The match is waiting.');return;}
  if(e.code===gameSettings.bindings.scoreboard){if(!state.paused&&!keys.has(e.code)){keys.add(e.code);showMatchTable(true);}return;}
  if(state.paused||state.phase!=='playing'||keys.has(e.code))return;
  keys.add(e.code);
  if(e.code===gameSettings.bindings.switchPlayer){switchControlledPlayer();return;}
  if(e.code===gameSettings.bindings.jump)jump(false);
  if(e.code===gameSettings.bindings.dash)jump(true);
  if(e.code===gameSettings.bindings.slide)slide();
  if(e.code===gameSettings.bindings.pop)popBall();
  if(e.code===gameSettings.bindings.abilityR)activateAbility('R');
  if(e.code===gameSettings.bindings.abilityT)activateAbility('T');
  if(e.code===gameSettings.bindings.abilityF)activateAbility('F');
  if(e.code===gameSettings.bindings.abilityG)activateAbility('G');
  if(e.code===gameSettings.bindings.camera){state.cameraMode=state.cameraMode===3?1:3;toast(state.cameraMode===1?'FIRST PERSON':'THIRD PERSON');}
  if(e.code===gameSettings.bindings.shoot){state.charging=true;state.charge=0;$('#power-wrap').classList.add('visible');}
  if(e.code===gameSettings.bindings.pass){state.passCharging=true;state.passStart=performance.now();}
}
function releasePass(){const duration=performance.now()-state.passStart;if(duration<210)performDribble();else shoot(Math.min(1,(duration-210)/700),true);state.passCharging=false;}
function onKeyUp(e){keys.delete(e.code);if(e.code===gameSettings.bindings.scoreboard)showMatchTable(false);if(e.code===gameSettings.bindings.shoot&&state.charging){if(state.phase==='playing'&&!state.paused&&!state.settingsOpen)shoot(state.charge,false);state.charging=false;state.charge=0;$('#power-wrap').classList.remove('visible');}if(e.code===gameSettings.bindings.pass&&state.passCharging){if(state.phase==='playing')releasePass();else state.passCharging=false;}}
window.addEventListener('keydown',onKeyDown);window.addEventListener('keyup',onKeyUp);function handleFocusLoss(){keys.clear();cancelChargedActions();showMatchTable(false);if(!state.paused&&!state.finished)setOverlay(true,'PAUSED','WINDOW LOST FOCUS · MATCH PAUSED');}window.addEventListener('blur',handleFocusLoss);document.addEventListener('visibilitychange',()=>{if(document.hidden)handleFocusLoss();});
canvas.addEventListener('click',()=>{if(!state.paused&&!state.mouseLocked)canvas.requestPointerLock?.();});
document.addEventListener('pointerlockchange',()=>{state.mouseLocked=document.pointerLockElement===canvas;});
document.addEventListener('mousemove',e=>{if(state.mouseLocked&&!state.paused){const sensitivity=.0024*gameSettings.sensitivity;const vertical=(gameSettings.invertY?-1:1)*e.movementY*sensitivity*.5;if(keys.has(gameSettings.bindings.freeLook)){state.freeLookYaw-=e.movementX*sensitivity;state.freeLookPitch=THREE.MathUtils.clamp(state.freeLookPitch+vertical,-.35,.55);}else{state.yaw-=e.movementX*sensitivity;state.cameraPitch=THREE.MathUtils.clamp(state.cameraPitch+vertical,-.16,.55);}if(player.effects.curve>0&&!keys.has(gameSettings.bindings.freeLook))state.curveInput=THREE.MathUtils.clamp(state.curveInput-e.movementX*.003,-1,1);}});
window.addEventListener('mousedown',e=>{if(!remappingAction)return;e.preventDefault();e.stopImmediatePropagation();const action=remappingAction;applyBinding(action,`Mouse${e.button}`);},true);
canvas.addEventListener('mousedown',e=>{if(state.paused||state.phase!=='playing')return;const code=`Mouse${e.button}`;if(code===gameSettings.bindings.shoot){state.charging=true;state.charge=0;$('#power-wrap').classList.add('visible');}if(code===gameSettings.bindings.pass){state.passCharging=true;state.passStart=performance.now();}});
canvas.addEventListener('mouseup',e=>{ const code=`Mouse${e.button}`;if(state.phase!=='playing'){state.charging=false;state.passCharging=false;$('#power-wrap').classList.remove('visible');return;}if(code===gameSettings.bindings.shoot&&state.charging){shoot(state.charge,false);state.charging=false;state.charge=0;$('#power-wrap').classList.remove('visible');}if(code===gameSettings.bindings.pass&&state.passCharging)releasePass();});
canvas.addEventListener('contextmenu',e=>e.preventDefault());
canvas.addEventListener('wheel',e=>{if(!state.paused&&state.phase==='playing'&&Math.abs(e.deltaY)>0)popBall(e.deltaY<0?5:3,e.deltaY<0?5.5:3);},{passive:true});
function setTrainingMode(enabled){if(state.training===enabled)return;state.training=enabled;state.phase='playing';state.phaseTimer=0;state.finished=false;state.overtime=false;state.score=[0,0];state.touches=0;state.matchStats={shots:0};resetMatchStats();state.time=MATCH_DURATION_SECONDS;state.replaySampleAccumulator=0;replayRecorder.clear();state.replayFrames=[];$('#goal-banner').hidden=true;$('#replay-banner').hidden=true;$('#kickoff-banner').hidden=true;updateScoreboard();app.classList.toggle('training',enabled);$('#training-toggle').innerHTML=enabled?'◎ &nbsp;TRAINING: ON':'◎ &nbsp;TRAINING: OFF';$('#mode-label').textContent=enabled?'FREE TRAINING':'PRACTICE MATCH';$('#objective-text').textContent=enabled?'TRAINING ARENA · NO MATCH STATS':'WIN THE BALL. OWN THE MOMENT.';keeperLevel=0;goalKeeper.root.visible=!enabled;homeKeeper.root.visible=!enabled;$('#keeper-toggle').innerHTML='▣ &nbsp;KEEPER: OFF';resetKickoff();toast(enabled?'TRAINING MODE · STATS DISABLED':'PRACTICE MATCH · KICK OFF');}
function setKeeperLevel(level){if(level>0&&!state.training)setTrainingMode(true);keeperLevel=level;goalKeeper.root.visible=level>0;goalKeeper.root.position.set(0,0,-32.15);goalKeeper.root.rotation.y=Math.PI;goalKeeper.root.userData.keeperThinkTimer=0;goalKeeper.root.userData.keeperSaveCooldown=0;goalKeeper.root.userData.keeperDiveTimer=0;goalKeeper.root.userData.keeperHoldTimer=0;goalKeeper.body.rotation.set(0,0,0);const label=keeperLevels[level]?.label||'OFF';$('#keeper-toggle').innerHTML=`▣ &nbsp;KEEPER: ${label}`;toast(level?`TRAINING KEEPER · ${label}`:'TRAINING KEEPER OFF');}
function cycleBotDifficulty(){botDifficultyIndex=(botDifficultyIndex+1)%botBalance.difficulties.length;const label=currentBotDifficulty().label;$('#bot-difficulty-toggle').innerHTML=`⚔ &nbsp;BOT AI: ${label}`;toast(`OUTFIELD BOTS · ${label}`);}
function updateKeeperActor(keeper,dt,settings){const direction=Math.sign(keeper.root.position.z)||-1;const goalZ=direction*(FIELD.halfL-1.85);const data=keeper.root.userData;data.keeperThinkTimer=(data.keeperThinkTimer||0)-dt;data.keeperSaveCooldown=Math.max(0,(data.keeperSaveCooldown||0)-dt);data.keeperDiveTimer=Math.max(0,(data.keeperDiveTimer||0)-dt);let targetX=0,interceptTime=Infinity;
  if(ball.owner===keeper)targetX=keeper.root.position.x;else if(ball.position.z*direction>17){targetX=THREE.MathUtils.clamp(ball.position.x*.55,-2.8,2.8);if(!ball.owner&&ball.velocity.z*direction>1){const intercept=predictKeeperIntercept(ball.position,ball.velocity,goalZ,1.8,3.25);if(intercept){interceptTime=intercept.time;targetX=intercept.x;}}}
  if(data.keeperThinkTimer<=0){data.keeperThinkTimer=settings.thinkInterval;keeper.target.set(targetX,0,goalZ);}
  const difference=keeper.target.x-keeper.root.position.x;const step=THREE.MathUtils.clamp(difference,-settings.moveSpeed*dt,settings.moveSpeed*dt);keeper.velocity.x=step/Math.max(dt,.001);keeper.root.position.x+=step;keeper.root.position.z=goalZ;
  if(interceptTime<.42&&Math.abs(targetX-keeper.root.position.x)>.55&&data.keeperDiveTimer<=0){data.keeperDiveTimer=.48;data.diveSide=Math.sign(targetX-keeper.root.position.x);}
  keeper.body.rotation.z=data.keeperDiveTimer>0?data.diveSide*.62*Math.min(1,data.keeperDiveTimer/.16):0;keeper.body.position.y=0;
}
function distributeKeeperBall(keeper){const attackDirection=keeper.team==='home'?-1:1;const teammates=players.filter(actor=>actor.team===keeper.team&&!actor.isKeeper);const opponents=players.filter(actor=>actor.team!==keeper.team&&!actor.isKeeper);const target=chooseKeeperDistributionTarget({keeper,teammates,opponents,attackDirection});const aim=target?target.root.position.clone().sub(keeper.root.position):new THREE.Vector3(0,0,attackDirection);aim.y=0;if(aim.lengthSq()<.01)aim.set(0,0,attackDirection);aim.normalize();setBallOwner(null);ball.position.copy(keeper.root.position).addScaledVector(aim,.95);ball.position.y=.85;ball.velocity.copy(aim.multiplyScalar(target?13.5:16));ball.velocity.y=target?2.4:3.2;ball.spin=0;ball.lastTouch=keeper;keeper.kickTimer=.4;keeper.root.userData.keeperHoldTimer=0;toast(target?'KEEPER DISTRIBUTION · TEAM RELEASE':'KEEPER CLEARANCE');}
function updateKeepers(dt){const level=activeKeeperLevel();if(!level)return;const settings=keeperLevels[level];const active=state.training?[goalKeeper]:[goalKeeper,homeKeeper];for(const keeper of active)if(keeper.root.visible){updateKeeperActor(keeper,dt,settings);if(ball.owner===keeper){keeper.root.userData.keeperHoldTimer-=dt;if(keeper.root.userData.keeperHoldTimer<=0)distributeKeeperBall(keeper);}}}
function tryKeeperSave(keeper,settings){const data=keeper.root.userData;if(!keeper.root.visible||data.keeperSaveCooldown>0||ball.owner)return false;const reach=getKeeperSaveReach({baseReach:settings.reach,diveActive:data.keeperDiveTimer>0,diveSide:data.diveSide||0,keeperX:keeper.root.position.x,ballX:ball.position.x});if(!isKeeperSaveWindow(ball.position,ball.velocity,keeper.root.position.x,keeper.root.position.z,reach))return false;
  const direction=Math.sign(keeper.root.position.z);keeper.matchStats.saves++;data.keeperSaveCooldown=.45;data.keeperDiveTimer=.35;data.diveSide=Math.sign(ball.position.x-keeper.root.position.x)||1;const contested=players.some(actor=>actor.team!==keeper.team&&!actor.isKeeper&&actor.root.position.distanceTo(keeper.root.position)<1.8);
  if(shouldKeeperCatch({speed:ball.velocity.length(),height:ball.position.y,contested})){setBallOwner(keeper);ball.position.copy(keeper.root.position).add(new THREE.Vector3(0,1.15,-direction*.55));ball.velocity.set(0,0,0);ball.spin=0;ball.lastTouch=keeper;data.keeperHoldTimer=1.05;toast('CLEAN CLAIM · KEEPER DISTRIBUTING');return true;}
  ball.position.z=keeper.root.position.z-direction*1.1;ball.velocity.z=-direction*Math.abs(ball.velocity.z)*.72;ball.velocity.x+=keeper.velocity.x*.32;ball.velocity.y=Math.max(1.15,Math.abs(ball.velocity.y)*.38);ball.spin*=.35;ball.lastTouch=keeper;toast('KEEPER SAVE · BALL DEFLECTED');return true;
}
function tryActiveKeeperSaves(){const level=activeKeeperLevel();if(!level)return false;const settings=keeperLevels[level];const active=state.training?[goalKeeper]:[goalKeeper,homeKeeper];return active.some(keeper=>tryKeeperSave(keeper,settings));}
function startNewMatch(){state.score=[0,0];state.time=MATCH_DURATION_SECONDS;state.finished=false;state.careerRecorded=false;state.phase='kickoff';state.phaseTimer=KICKOFF_COUNTDOWN_SECONDS;state.overtime=false;state.matchEndedByGoal=false;state.goalScorer=null;state.goalTeam=0;state.replayActor=null;state.replayFrames=[];state.replaySampleAccumulator=0;state.replayTime=0;state.touches=0;state.matchStats={shots:0};replayRecorder.clear();resetMatchStats();for(const actor of players){actor.stamina=100;actor.cooldowns.slide=0;for(const ability of ['R','T','F','G']){actor.cooldowns[ability]=0;const effect=ability==='R'?'vision':ability==='T'?'burst':ability==='F'?'curve':'control';actor.effects[effect]=0;actor.effectStrength[effect]=1;}}$('#goal-banner').hidden=true;$('#replay-banner').hidden=true;$('#result-summary').classList.add('hidden');$('#resume-button').textContent='RESUME MATCH';$('#restart-button').hidden=false;$('#match-stat').innerHTML='0 <i>TOUCHES</i>';showMatchTable(false);updateScoreboard();resetKickoff();showKickoffPresentation(true);matchClock(0);setOverlay(false);toast('NEW MATCH · KICK OFF');}
$('#main-start').onclick=()=>{$('#main-menu').classList.add('hidden');if(state.training)setTrainingMode(false);startNewMatch();};$('#main-training').onclick=()=>{$('#main-menu').classList.add('hidden');if(!state.training)setTrainingMode(true);state.paused=false;toast('FREE TRAINING · BUILD YOUR EGO');};$('#main-roster').onclick=()=>openCharacterPicker(true);$('#main-settings').onclick=()=>openSettings(true);$('#pause-button').onclick=()=>state.finished?setOverlay(true,$('#modal-title').textContent,$('#modal-copy').textContent):setOverlay(!state.paused);$('#resume-button').onclick=()=>state.finished?startNewMatch():setOverlay(false);$('#restart-button').onclick=startNewMatch;
$('#character-open').onclick=openCharacterPicker;$('#character-close').onclick=closeCharacterPicker;$('#character-back').onclick=closeCharacterPicker;$('#settings-open').onclick=openSettings;$('#settings-close').onclick=closeSettings;$('#settings-back').onclick=closeSettings;document.querySelectorAll('.settings-tab').forEach(button=>button.addEventListener('click',()=>setSettingsTab(button.dataset.settingsTab)));$('#sensitivity-setting').addEventListener('input',event=>{gameSettings.sensitivity=Number(event.target.value);$('#sensitivity-value').textContent=`${gameSettings.sensitivity.toFixed(2)}×`;saveGameSettings();});$('#invert-y-setting').addEventListener('change',event=>{gameSettings.invertY=event.target.checked;saveGameSettings();});$('#fov-setting').addEventListener('input',event=>{gameSettings.fieldOfView=Number(event.target.value);camera.fov=gameSettings.fieldOfView;camera.updateProjectionMatrix();$('#fov-value').textContent=`${gameSettings.fieldOfView}°`;saveGameSettings();});$('#reset-bindings').onclick=()=>{gameSettings.bindings={...DEFAULT_BINDINGS};remappingAction=null;saveGameSettings();renderBindings();renderControlHints();toast('CONTROLS RESET TO DEFAULTS');};$('#training-toggle').onclick=()=>setTrainingMode(!state.training);$('#keeper-toggle').onclick=()=>setKeeperLevel((keeperLevel+1)%keeperLevels.length);$('#bot-difficulty-toggle').onclick=cycleBotDifficulty;
$('#training-reset').onclick=()=>{resetBall();ballGroup.position.copy(ball.position);toast('BALL RESET TO CENTRE');};

function clampPlayer(p){p.root.position.x=THREE.MathUtils.clamp(p.root.position.x,-FIELD.halfW+1,FIELD.halfW-1);p.root.position.z=THREE.MathUtils.clamp(p.root.position.z,-FIELD.halfL+1,FIELD.halfL-1);}
function updateUser(dt){
  const forward=new THREE.Vector3(Math.sin(state.yaw),0,-Math.cos(state.yaw));const right=new THREE.Vector3(forward.z,0,-forward.x);
  let input=new THREE.Vector3();if(keys.has(gameSettings.bindings.moveForward))input.add(forward);if(keys.has(gameSettings.bindings.moveBackward))input.sub(forward);if(keys.has(gameSettings.bindings.moveRight))input.add(right);if(keys.has(gameSettings.bindings.moveLeft))input.sub(right);if(input.lengthSq()>0)input.normalize();
  const sprint=keys.has(gameSettings.bindings.sprint)||state.touchSprint;const running=sprint&&input.lengthSq()>0&&player.stamina>1;const maxSpeed=(running?9.4:6.4)*(player.stats.speed/72)*(player.effects.burst>0?1+.65*player.effectStrength.burst:1)*(ball.owner===player&&player.effects.control>0?1-.12*player.effectStrength.control:1);
  if(running)player.stamina=Math.max(0,player.stamina-22*(78/player.stats.stamina)*dt);else player.stamina=Math.min(100,player.stamina+14*(player.stats.stamina/78)*dt);
  const desired=input.multiplyScalar(maxSpeed);const accelerationScale=player.stats.acceleration/76;const accel=player.root.userData.sliding>0?1.8:running?20*accelerationScale:24*accelerationScale;
  player.velocity.x=THREE.MathUtils.damp(player.velocity.x,desired.x,accel,dt);player.velocity.z=THREE.MathUtils.damp(player.velocity.z,desired.z,accel,dt);
  player.root.position.x+=player.velocity.x*dt;player.root.position.z+=player.velocity.z*dt;clampPlayer(player);
  if(input.lengthSq()>0){player.root.rotation.y=state.yaw;}
  player.root.userData.vy??=0;if(player.root.position.y>0||player.root.userData.vy>0){player.root.userData.vy-=18*dt;player.root.position.y=Math.max(0,player.root.position.y+player.root.userData.vy*dt);if(player.root.position.y===0)player.root.userData.vy=0;}
  if(player.root.userData.sliding>0){player.root.userData.sliding-=dt;player.velocity.multiplyScalar(Math.max(.2,1-dt*1.8));}
  player.body.position.y=player.root.position.y;player.body.rotation.z=player.root.userData.sliding>0?.5:0;
  player.phase+=dt*(running?13:5);for(const [i,child] of player.body.children.entries()){if(child.geometry?.type==='CapsuleGeometry'&&i>=4)child.rotation.x=Math.sin(player.phase+(i%2)*Math.PI)*.35;}
  if(state.charging){state.charge=Math.min(1,state.charge+dt*.62);$('#power-fill').style.width=`${state.charge*100}%`;updateTrajectory();}else trajectory.visible=false;
}
function updateTrajectory(){const points=[];const direction=new THREE.Vector3(Math.sin(state.yaw),.15,-Math.cos(state.yaw)).normalize();const origin=player.root.position.clone().addScaledVector(direction,1);origin.y=.65;const power=9+state.charge*19;for(let t=0;t<1.5;t+=.12){const point=origin.clone().addScaledVector(direction,power*t);point.y=Math.max(.1,.65+power*.15*t-9.8*t*t*.5);points.push(point);}trajectory.geometry.dispose();trajectory.geometry=new THREE.BufferGeometry().setFromPoints(points);trajectory.visible=true;}

function findOpenForwardTeammate(playerActor,attackDirection){const ownProgress=getTeamProgress(playerActor.root.position.z,attackDirection);const defenders=players.filter(candidate=>candidate.team!==playerActor.team&&!candidate.isKeeper);return players.filter(candidate=>candidate!==playerActor&&candidate.team===playerActor.team&&!candidate.isKeeper).map(candidate=>({candidate,progress:getTeamProgress(candidate.root.position.z,attackDirection),marking:Math.min(Infinity,...defenders.map(defender=>defender.root.position.distanceTo(candidate.root.position)))})).filter(entry=>entry.progress>ownProgress+2&&entry.marking>4.2).sort((a,b)=>b.progress-a.progress)[0]?.candidate||null;}
function botShoot(p,target,difficulty){const direction=target.clone().sub(p.root.position);direction.x+=(Math.random()-.5)*difficulty.shotSpread;direction.y=.19;direction.normalize();setBallOwner(null);p.kickTimer=.38;ball.position.copy(p.root.position).addScaledVector(direction,.82);ball.position.y=.86;ball.velocity.copy(direction.multiplyScalar(13+Math.random()*4));ball.lastTouch=p;p.matchStats.shots++;p.matchStats.touches++;}
function botPass(p,target,difficulty){if(!target)return false;const direction=target.root.position.clone().sub(p.root.position);direction.y=0;if(direction.lengthSq()<1)return false;direction.normalize();setBallOwner(null);p.kickTimer=.3;ball.position.copy(p.root.position).addScaledVector(direction,.82);ball.position.y=.65;ball.velocity.copy(direction.multiplyScalar(7.5+Math.random()*1.5)).setY(.22);ball.lastTouch=p;p.matchStats.passes++;p.matchStats.touches++;return true;}
function botSlideTackle(p,carrier,difficulty){const direction=carrier.root.position.clone().sub(p.root.position);direction.y=0;if(direction.lengthSq()<.01)return false;direction.normalize();p.stamina=Math.max(0,p.stamina-13);p.root.userData.tackleCooldown=difficulty.tackleCooldown;p.root.userData.sliding=.58;p.velocity.addScaledVector(direction,5.8);const ballDirection=new THREE.Vector3(Math.sin(carrier.root.rotation.y),0,-Math.cos(carrier.root.rotation.y));setBallOwner(null);ball.position.copy(carrier.root.position).addScaledVector(ballDirection,.9);ball.position.y=.55;ball.velocity.copy(direction.multiplyScalar(7.5)).add(carrier.velocity.clone().multiplyScalar(.2));ball.velocity.y=.6;ball.lastTouch=p;p.kickTimer=.35;p.matchStats.tackles++;return true;}
function botMove(p,dt){const pos=p.root.position;p.stamina=Math.min(100,p.stamina+12*dt);p.root.userData.tackleCooldown=Math.max(0,(p.root.userData.tackleCooldown||0)-dt);p.root.userData.sliding=Math.max(0,(p.root.userData.sliding||0)-dt);const home=p.team==='home';const attackDir=home?-1:1;let target;
  const hasPossession=ball.owner===p;
  if(hasPossession){const difficulty=currentBotDifficulty();p.aiDecisionTimer-=dt;const goalPoint=new THREE.Vector3(0,0,attackDir*(FIELD.halfL-1));const keeper=players.find(candidate=>candidate.isKeeper&&candidate.team!==p.team);const shotPoint=new THREE.Vector3(chooseShotTargetX({keeperX:keeper?.root.position.x??0}),0,goalPoint.z);const goalDistance=pos.distanceTo(goalPoint);const defenders=players.filter(candidate=>candidate.team!==p.team&&!candidate.isKeeper);const pressureDistance=Math.min(Infinity,...defenders.map(defender=>defender.root.position.distanceTo(pos)));const support=findOpenForwardTeammate(p,attackDir);if(p.aiDecisionTimer<=0){p.aiDecisionTimer=difficulty.decisionInterval*(.85+Math.random()*.3);const action=chooseBotAction({goalDistance,pressureDistance,openForwardPass:Boolean(support),difficulty,shotRoll:Math.random(),passRoll:Math.random()});if(action==='shoot'){botShoot(p,shotPoint,difficulty);return;}if(action==='pass'&&botPass(p,support,difficulty))return;}target=new THREE.Vector3(THREE.MathUtils.clamp(pos.x*.72,-9,9),0,pos.z+attackDir*4.5);
  }else if(!ball.owner){const rivals=players.filter(q=>q.team!==p.team&&q!==player&&!q.isKeeper);const nearestRival=Math.min(...rivals.map(q=>q.root.position.distanceTo(ball.position)));const teammateNear=players.some(q=>q!==p&&q.team===p.team&&!q.isKeeper&&q.root.position.distanceTo(ball.position)<p.root.position.distanceTo(ball.position));if(nearestRival>p.root.position.distanceTo(ball.position)||!teammateNear)target=new THREE.Vector3(ball.position.x,0,ball.position.z);else target=new THREE.Vector3(pos.x*.8,0,home?Math.min(14,ball.position.z+8):Math.max(-14,ball.position.z-8));
  }else if(ball.owner.team!==p.team){const carrier=ball.owner;const pressure=p.root.position.distanceTo(carrier.root.position);const chaser=chooseDefensiveChaser({carrier,defenders:players});const difficulty=currentBotDifficulty();if(shouldBotTackle({isChaser:p===chaser,distance:pressure,stamina:p.stamina,cooldown:p.root.userData.tackleCooldown||0})){botSlideTackle(p,carrier,difficulty);return;}if(p===chaser&&pressure<12*difficulty.pressureScale)target=carrier.root.position.clone();else target=new THREE.Vector3(pos.x*.75,0,home?Math.min(18,ball.position.z+10):Math.max(-18,ball.position.z-10));
  }else {const carrier=ball.owner;const lane=p.number===8?-5:5;target=new THREE.Vector3(THREE.MathUtils.clamp(carrier.root.position.x+lane,-15,15),0,carrier.root.position.z+attackDir*(p.number===9?8:4));}
  p.target.copy(target);
  const delta=target.clone().sub(pos);delta.y=0;const distance=delta.length();if(distance>1){delta.normalize();const speed=hasPossession?5.4:6.3;p.velocity.x=THREE.MathUtils.damp(p.velocity.x,delta.x*speed,5,dt);p.velocity.z=THREE.MathUtils.damp(p.velocity.z,delta.z*speed,5,dt);pos.x+=p.velocity.x*dt;pos.z+=p.velocity.z*dt;p.root.rotation.y=Math.atan2(delta.x,-delta.z);}else{p.velocity.x=THREE.MathUtils.damp(p.velocity.x,0,5,dt);p.velocity.z=THREE.MathUtils.damp(p.velocity.z,0,5,dt);}
  clampPlayer(p);p.phase+=dt*7;p.body.position.y=p.root.userData.sliding>0?0:Math.abs(Math.sin(p.phase))*Math.min(.08,distance*.02);p.body.rotation.z=p.root.userData.sliding>0?.5:0;}
function updateBots(dt){for(const p of [...userSquad,...opponents])if(!p.isUser)botMove(p,dt);}
function updateBall(dt){
  for(const p of players)p.kickTimer=Math.max(0,p.kickTimer-dt);
  if(ball.owner){const owner=ball.owner;const direction=new THREE.Vector3(Math.sin(owner.isUser?state.yaw:owner.root.rotation.y),0,-Math.cos(owner.isUser?state.yaw:owner.root.rotation.y));const side=new THREE.Vector3(direction.z,0,-direction.x);ball.position.copy(owner.root.position).addScaledVector(direction,.84).addScaledVector(side,.1*Math.sin(state.animationTime*7));ball.position.y=.45+owner.root.position.y*.7;ball.velocity.copy(owner.velocity);}
  else {ball.velocity.y-=9.8*dt;ball.velocity.x+=-ball.velocity.z*ball.spin*dt*.055;ball.velocity.z+=ball.velocity.x*ball.spin*dt*.055;ball.position.addScaledVector(ball.velocity,dt);ball.velocity.multiplyScalar(Math.pow(.988,dt*60));ball.spin*=Math.pow(.985,dt*60);if(ball.position.y<.4){ball.position.y=.4;if(ball.velocity.y<-.7)ball.velocity.y*=-.56;else ball.velocity.y=0;ball.velocity.x*=.985;ball.velocity.z*=.985;}}
  ball.position.x=THREE.MathUtils.clamp(ball.position.x,-FIELD.halfW+.4,FIELD.halfW-.4);
  tryActiveKeeperSaves();
  if(ball.position.z < -FIELD.halfL-1.7){if(Math.abs(ball.position.x)<4.2&&ball.position.y<3.5&&!state.training)goal(0);else{ball.position.z=-FIELD.halfL-1.7;ball.velocity.z=Math.abs(ball.velocity.z)*.62;}}
  if(ball.position.z > FIELD.halfL+1.7){if(Math.abs(ball.position.x)<4.2&&ball.position.y<3.5&&!state.training)goal(1);else{ball.position.z=FIELD.halfL+1.7;ball.velocity.z=-Math.abs(ball.velocity.z)*.62;}}
  if(!ball.owner){let nearest=null,best=Infinity;for(const p of players){if(p.isKeeper)continue;const d=ball.position.distanceTo(p.root.position.clone().add(new THREE.Vector3(0,.75,0)));const control=p.isUser?1.25*(p.stats.ballControl/74)+(p.effects.control>0?0.45*p.effectStrength.control:0)+(p.effects.vision>0?0.35*p.effectStrength.vision:0):1.25;if(d<control&&d<best&&ball.position.y<2.7&&p.kickTimer<=0){nearest=p;best=d;}}
    if(nearest&&ball.velocity.length()<10.5){setBallOwner(nearest);nearest.matchStats.touches++;if(!nearest.isUser)nearest.aiDecisionTimer=currentBotDifficulty().decisionInterval;ball.velocity.set(0,0,0);if(nearest.isUser){state.touches++;$('#match-stat').innerHTML=`${state.touches} <i>TOUCHES</i>`;}}
  }
  // AI's possession and first-touch recovery are handled using the same ball collision radius.
  ballGroup.position.copy(ball.position);ballMesh.rotation.x+=ball.velocity.z*dt;ballMesh.rotation.z-=ball.velocity.x*dt;ballLines.rotation.copy(ballMesh.rotation);
}
function matchClock(dt){
  if(!state.training&&!state.paused&&!state.finished&&state.phase==='playing'&&!state.overtime){state.time=Math.max(0,state.time-dt);if(state.time<=0){if(state.score[0]===state.score[1]){state.overtime=true;toast('GOLDEN GOAL · NEXT SCORE WINS');}else{state.finished=true;state.phase='ended';showMatchResult('FULL TIME');}}}
  if(state.phase==='kickoff'){$('#clock').textContent=`KICKOFF ${Math.max(1,Math.ceil(state.phaseTimer))}`;return;}
  if(state.overtime){$('#clock').textContent='GOLDEN GOAL';return;}
  const mins=Math.floor(state.time/60),secs=Math.floor(state.time%60);$('#clock').textContent=`${String(mins).padStart(2,'0')}:${String(secs).padStart(2,'0')}`;
}
function hud(dt){$('#stamina-fill').style.width=`${player.stamina}%`;$('#stamina-number').textContent=Math.round(player.stamina);$('#ball-status').textContent=ball.owner===player?'IN POSSESSION':ball.owner?`${ball.owner.name.toUpperCase()} HAS BALL`:'BALL FREE';$('#match-stat').innerHTML=`${state.touches} <i>TOUCHES</i>`;
  const mapDot=(selector,position)=>{const dot=$(selector);dot.style.left=`${THREE.MathUtils.clamp((position.x+FIELD.halfW)/FIELD.width*100,2,98)}%`;dot.style.top=`${THREE.MathUtils.clamp((position.z+FIELD.halfL)/FIELD.length*100,2,98)}%`;};
  mapDot('.map-dot.me',player.root.position);mapDot('.map-dot.ball',ball.position);mapDot('.map-dot.foe',opponents[0].root.position);
  player.cooldowns.slide=Math.max(0,player.cooldowns.slide-dt);
  for(const key of ['R','T','F','G']){player.cooldowns[key]=Math.max(0,player.cooldowns[key]-dt);const item=document.querySelector(`.ability[data-ability="${key}"]`);const stateEl=item.querySelector('.ability-state');const active=key==='R'?player.effects.vision:key==='T'?player.effects.burst:key==='F'?player.effects.curve:player.effects.control;item.classList.toggle('cooldown',player.cooldowns[key]>.01);item.classList.toggle('active',active>0);stateEl.textContent=active>0?'ACTIVE':player.cooldowns[key]>.01?`${Math.ceil(player.cooldowns[key])}s`:'READY';}
  for(const k of ['vision','burst','curve','control']){player.effects[k]=Math.max(0,player.effects[k]-dt);if(player.effects[k]===0)player.effectStrength[k]=1;}
  visionAura.visible=player.effects.vision>0;visionAura.position.set(player.root.position.x,.06,player.root.position.z);visionAura.scale.setScalar(1+Math.sin(state.animationTime*4)*.06);
  visionPaths.forEach((path,index)=>{path.visible=player.effects.vision>0;if(path.visible){const from=opponents[index].root.position,to=opponents[index].target;const positions=path.geometry.attributes.position;positions.setXYZ(0,from.x,.09,from.z);positions.setXYZ(1,to.x,.09,to.z);positions.needsUpdate=true;path.geometry.computeBoundingSphere();}});
  if(state.tableVisible){state.tableRefresh+=dt;if(state.tableRefresh>=.25){state.tableRefresh=0;renderMatchTable();}}
  if(state.toastTimer>0){state.toastTimer-=dt;if(state.toastTimer<=0)$('#toast').classList.remove('show');}
}
function updateCamera(dt){const focus=state.phase==='replay'&&state.replayActor?state.replayActor:player;const useFreeLook=focus.isUser&&state.phase!=='replay'&&keys.has(gameSettings.bindings.freeLook);if(!useFreeLook){state.freeLookYaw=THREE.MathUtils.damp(state.freeLookYaw,0,6,dt);state.freeLookPitch=THREE.MathUtils.damp(state.freeLookPitch,0,6,dt);}const yaw=(focus.isUser?state.yaw:focus.root.rotation.y)+(focus.isUser?state.freeLookYaw:0);const cameraPitch=state.cameraPitch+(focus.isUser?state.freeLookPitch:0);const forward=new THREE.Vector3(Math.sin(yaw),0,-Math.cos(yaw));let desired;
 if(state.cameraMode===1&&state.phase!=='replay'){desired=focus.root.position.clone().add(new THREE.Vector3(0,1.72,0));camera.position.lerp(desired,.25);camera.lookAt(desired.clone().add(forward.clone().multiplyScalar(14)).add(new THREE.Vector3(0,-cameraPitch*12,0)));}
 else {desired=focus.root.position.clone().addScaledVector(forward,-9.5).add(new THREE.Vector3(0,5.8,0));camera.position.lerp(desired,1-Math.exp(-5*dt));const look=state.phase==='replay'?ball.position.clone().add(new THREE.Vector3(0,.8,0)):focus.root.position.clone().addScaledVector(forward,8).add(new THREE.Vector3(0,1.8-cameraPitch*3,0));camera.lookAt(look);}
}
function animate(){requestAnimationFrame(animate);const dt=Math.min(clock.getDelta(),.04);state.animationTime+=dt;
 if(!state.paused){if(state.phase==='playing'){updateUser(dt);updateBots(dt);updateKeepers(dt);updateBall(dt);matchClock(dt);recordReplay(dt);}else{updateMatchFlow(dt);matchClock(0);}hud(dt);}else hud(0);
 updateCamera(dt);renderer.render(scene,camera);
}
window.addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));});
renderCharacterOptions();renderControlHints();renderCareerRank();applyCharacter(selectedAtBoot,false);resetKickoff();$('#kickoff-banner').hidden=true;$('#clock').textContent='READY';$('#main-menu').classList.remove('hidden');state.paused=true;animate();
