import * as fs from 'fs';
import * as path from 'path';
import * as http from 'http';
import { exec } from 'child_process';
import { fileURLToPath } from 'url';
import * as helper from './helpers.cjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// settings
let targetWidth = 1920;
let targetHeight = 1200;

let outPadding = 100;
let inMinPadding = 36;

let bgColor = '#FEFEFE';

// border settings (applied as an outline outside the image)
let borderEnabled = true;
let borderWidth = 24;
let borderColor = '#FFF';

// shadow settings
let shadowEnabled = true;
let shadowColor = 'rgba(0, 0, 0, 0.12)';
let shadowBlur = 60;
let shadowSpread = 0;
let shadowOffsetX = 30;
let shadowOffsetY = 30;

let autoStart = true;

// load sources first
let imageSets = {};
let setNameArray = [];

let files = fs.readdirSync(path.join(__dirname, 'source-thumbnails'));

for (let i = 0; i < files.length; i++) {
    let nameData = helper.processFileName(files[i]);

    if (Array.isArray(imageSets[nameData.name]) === false) {
        imageSets[nameData.name] = [];
        setNameArray.push(nameData.name);
    }

    imageSets[nameData.name].push(files[i]);
}

let config = {
    targetWidth,
    targetHeight,
    outPadding,
    inMinPadding,
    bgColor,
    border: {
        enabled: borderEnabled,
        width: borderWidth,
        color: borderColor
    },
    shadow: {
        enabled: shadowEnabled,
        color: shadowColor,
        blur: shadowBlur,
        spread: shadowSpread,
        offsetX: shadowOffsetX,
        offsetY: shadowOffsetY
    },
    imageBasePath: '/source-thumbnails/',
    autoStart,
    sets: setNameArray.map((name) => ({
        name,
        files: imageSets[name]
    }))
};

let configPath = path.join(__dirname, 'renderer', 'config.json');
fs.writeFileSync(configPath, JSON.stringify(config, null, 2), 'utf8');
console.log(`Config written: ${configPath}`);

const serverRoot = __dirname;
const port = 5173;

const server = http.createServer((req, res) => {
    let requestUrl = decodeURIComponent(req.url || '/');
    if (requestUrl === '/') {
        requestUrl = '/renderer/index.html';
    }
    let filePath = path.normalize(path.join(serverRoot, requestUrl));

    if (!filePath.startsWith(serverRoot)) {
        res.statusCode = 403;
        res.end('Forbidden');
        return;
    }

    fs.readFile(filePath, (err, data) => {
        if (err) {
            res.statusCode = 404;
            res.end('Not found');
            return;
        }

        let ext = path.extname(filePath).toLowerCase();
        let contentType = 'application/octet-stream';
        if (ext === '.html') contentType = 'text/html';
        if (ext === '.js') contentType = 'text/javascript';
        if (ext === '.json') contentType = 'application/json';
        if (ext === '.png') contentType = 'image/png';
        if (ext === '.jpg' || ext === '.jpeg') contentType = 'image/jpeg';

        res.setHeader('Content-Type', contentType);
        res.end(data);
    });
});

server.listen(port, () => {
    let url = `http://localhost:${port}/renderer/index.html`;
    console.log(`Renderer running at ${url}`);
    exec(`start "" "${url}"`);
});