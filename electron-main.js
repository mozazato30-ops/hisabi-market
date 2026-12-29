const { app, BrowserWindow, Menu, shell } = require('electron');
const path = require('path');

function createMainWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 780,
    minHeight: 600,
    title: 'حسابي ماركت — متتبع مبيعات السوبر ماركت اليومية',
    backgroundColor: '#f4f6f5',
    autoHideMenuBar: true,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  // Hide default menu bar for a clean POS desktop feel
  Menu.setApplicationMenu(null);

  // Load local app UI
  win.loadFile(path.join(__dirname, 'index.html'));

  // Open any external links safely in default browser
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('http://') || url.startsWith('https://')) {
      shell.openExternal(url);
      return { action: 'deny' };
    }
    return { action: 'allow' };
  });

  // Press F12 or Ctrl+Shift+I only if needed? Keep clean for store cashiers.
}

app.whenReady().then(() => {
  createMainWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
