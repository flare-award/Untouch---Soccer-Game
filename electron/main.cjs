const path = require('node:path');
const { app, BrowserWindow } = require('electron');
const { pathToFileURL } = require('node:url');

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    const window = BrowserWindow.getAllWindows()[0];
    if (window) {
      if (window.isMinimized()) window.restore();
      window.focus();
    }
  });

  function createWindow() {
    const gameHtml = path.join(__dirname, '..', 'dist-desktop', 'index.html');
    const window = new BrowserWindow({
      title: 'BLUE LOCK: EGOIST PROJECT',
      width: 1440,
      height: 900,
      minWidth: 1024,
      minHeight: 640,
      show: false,
      autoHideMenuBar: true,
      backgroundColor: '#080c11',
      webPreferences: {
        preload: path.join(__dirname, 'preload.cjs'),
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: true,
        spellcheck: false,
      },
    });
    const trustedGameUrl = pathToFileURL(gameHtml).href;
    window.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
    window.webContents.on('will-navigate', (event, url) => {
      if (url !== trustedGameUrl) event.preventDefault();
    });
    window.once('ready-to-show', () => window.show());
    window.loadFile(gameHtml);
  }

  app.whenReady().then(() => {
    app.setAppUserModelId('com.bluelock.egoistproject');
    createWindow();
    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
  });

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit();
  });
}
