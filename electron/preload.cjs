const { contextBridge } = require('electron');

contextBridge.exposeInMainWorld('blueLockDesktop', Object.freeze({
  isDesktop: true,
  platform: process.platform,
}));
