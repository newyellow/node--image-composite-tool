import * as PImage from 'pureimage';
import * as fs from 'fs';
import * as helper from './helpers.cjs';

// settings
let targetWidth = 1920;
let targetHeight = 1200;

let outPadding = 100;
let inMinPadding = 60;

let bgColor = '#FFF';

// load sources first
let imageSets = {};
let setNameArray = [];

let files = fs.readdirSync('./source-thumbnails');

for (let i = 0; i < files.length; i++) {
    let nameData = helper.processFileName(files[i]);

    if (Array.isArray(imageSets[nameData.name]) === false) {
        imageSets[nameData.name] = [];
        setNameArray.push(nameData.name);
    }

    imageSets[nameData.name].push(files[i]);
}

// composite images
for (let i = 0; i < setNameArray.length; i++) {
    let finalFileName = setNameArray[i] + '-composite.png';
    let name = setNameArray[i];
    let images = imageSets[name];

    let thumbnails = [];

    for (let j = 0; j < images.length; j++) {

        let img = await PImage.decodePNGFromStream(fs.createReadStream('./source-thumbnails/' + images[j]));
        thumbnails.push(img);

        // PImage.decodePNGFromStream(fs.createReadStream('./source-thumbnails/' + images[j])).then((img) => {
        //     console.log(img);
        //     console.log(img.width);
        // });
    }

    let drawWidth = targetWidth - outPadding * 2;
    let drawHeight = targetHeight - outPadding * 2;
    let layoutSetting = helper.calculateImageLayout(thumbnails[0].width, thumbnails[0].height, thumbnails.length, drawWidth, drawHeight, inMinPadding);

    let canvas = PImage.make(targetWidth, targetHeight);
    let ctx = canvas.getContext('2d');

    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, targetWidth, targetHeight);

    for (let j = 0; j < thumbnails.length; j++) {
        // let x = layoutSetting.xPadding + (layoutSetting.xPadding + layoutSetting.imageWidth) * (j % layoutSetting.xCount);
        // let y = layoutSetting.yPadding + (layoutSetting.yPadding + layoutSetting.imageHeight) * Math.floor(j / layoutSetting.xCount);
        let xIndex = j % layoutSetting.xCount;
        let yIndex = Math.floor(j / layoutSetting.xCount);

        let sWidth = thumbnails[j].width;
        let sHeight = thumbnails[j].height;

        let targetWidth = Math.floor(layoutSetting.resultScale * thumbnails[j].width);
        let targetHeight = Math.floor(layoutSetting.resultScale * thumbnails[j].height);

        let posX = outPadding + layoutSetting.xOutPadding + (layoutSetting.xInPadding + targetWidth) * xIndex;
        let posY = outPadding + layoutSetting.yOutPadding + (layoutSetting.yInPadding + targetHeight) * yIndex;

        console.log(`posX: ${posX}, posY: ${posY}, sWidth: ${sWidth}, sHeight: ${sHeight}, targetWidth: ${targetWidth}, targetHeight: ${targetHeight}`);
        ctx.drawImage(thumbnails[j], 0, 0, sWidth, sHeight, posX, posY, targetWidth, targetHeight);
        // ctx.drawImage(thumbnails[j], posX, posY, sWidth, sHeight, 0, 0, targetWidth, targetHeight);
    }
    // console.log(thumbnails);

    PImage.encodePNGToStream(canvas, fs.createWriteStream('./result-images/' + finalFileName)).then(() => {
        console.log(`File Written: ${finalFileName}`);
    })
        .catch((e) => {
            console.log(`Error Writing File: ${finalFileName}`);
        });
}