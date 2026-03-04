const {
  app,
  BrowserWindow,
  nativeTheme,
  Menu,
  shell,
  ipcMain,
} = require("electron");
const path = require("node:path");
const { aboutWindow } = require("../about/about-window");

const mainWindow = () => {
  nativeTheme.themeSource = "dark";
  const window = new BrowserWindow({
    width: 800,
    height: 600,
    resizable: false,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
    },
    maximizable: false,
    icon: path.join(__dirname, "..", "..", "public", "assets", "icon.png"),
  });

  Menu.setApplicationMenu(
    Menu.buildFromTemplate([
      {
        label: "Arquivo",
        submenu: [
          { label: "Sair", click: () => app.quit(), accelerator: "Alt+F4" },
        ],
      },
      {
        label: "Exibir",
        submenu: [
          { label: "Recarregar", role: "reload" },
          { label: "Ferramentas do Desenvolvedor", role: "toggleDevTools" },
          { type: "separator" },
          { label: "Adicionar Zoom", role: "zoomIn" },
          { label: "Diminuir Zoom", role: "zoomOut" },
          { label: "Restaurar Zoom", role: "resetZoom" },
        ],
      },
      {
        label: "Ajuda",
        submenu: [
          {
            label: "Plataforma",
            click: () => {
              shell
                .openExternal(
                  "https://www.meuleilaoonline.com/dashboard?page=1&qtdItemsPerPage=10&orderBy=discount&orderByDirection=desc"
                )
                .catch((err) => {
                  console.error("Failed to open external link:", err);
                });
            },
          },
          {
            label: "Venda Imóveis Caixa",
            click: () => {
              shell
                .openExternal(
                  "https://venda-imoveis.caixa.gov.br/sistema/download-lista.asp"
                )
                .catch((err) => {
                  console.error("Failed to open external link:", err);
                });
            },
          },
          { type: "separator" },
          { label: "Sobre", click: () => aboutWindow() },
        ],
      },
    ])
  );

  window.loadFile("src/screens/main/index.html");

  ipcMain.on("window-main-reload", () => {
    if (window) {
      setTimeout(() => {
        window.reload();
      }, 1000);
    }
  });
};

exports.mainWindow = mainWindow;
