const { app, BrowserWindow, shell, Menu } = require('electron');
const path = require('path');
const fs = require('fs');

const APP_URL = process.env.CLEARLEDGER_APP_URL || '';

function createWindow() {
  const mainWindow = new BrowserWindow({
    width: 1280,
    height: 840,
    minWidth: 380,
    minHeight: 640,
    title: 'BORINA PERSONAL FINANCE PRO',
    icon: path.join(__dirname, 'build', 'icon.ico'),
    autoHideMenuBar: true,
    backgroundColor: '#F8FAFC',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  // Remove default browser-style menu bar for standalone desktop experience
  Menu.setApplicationMenu(null);

  // Open external links in the user's default system browser, while allowing OAuth popups
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (
      url.startsWith('https://accounts.google.com') ||
      url.includes('firebaseapp.com/__/auth')
    ) {
      return { action: 'allow' };
    }
    shell.openExternal(url);
    return { action: 'deny' };
  });

  const localDistIndex = path.join(__dirname, 'web-dist', 'index.html');
  if (fs.existsSync(localDistIndex)) {
    mainWindow.loadFile(localDistIndex);
  } else if (APP_URL) {
    mainWindow.loadURL(APP_URL);
  } else {
    mainWindow.loadURL('http://localhost:3000');
  }
}

app.setAppUserModelId('com.borina.personalfinancepro');

app.whenReady().then(() => {
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
