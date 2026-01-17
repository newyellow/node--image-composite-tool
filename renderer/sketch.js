let config = null;
let isRendering = false;
let startButton = null;

async function setup() {
  config = await loadJSON('config.json');
  createCanvas(config.targetWidth, config.targetHeight);
  pixelDensity(1);
  noLoop();

  startButton = createButton('Render & Download');
  startButton.position(12, 12);
  startButton.mousePressed(() => {
    if (!isRendering) {
      renderAllSets();
    }
  });

  if (config.autoStart) {
    renderAllSets();
  }
}

function draw() {}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function loadImageAsync(path) {
  return new Promise((resolve, reject) => {
    loadImage(path, img => resolve(img), err => reject(err));
  });
}

function calculateScaleRatio(xCount, yCount, sourceWidth, sourceHeight, canvasWidth, canvasHeight, minPadding) {
  const remainWidth = canvasWidth - minPadding * (xCount - 1);
  const remainHeight = canvasHeight - minPadding * (yCount - 1);

  const avgWidth = remainWidth / xCount;
  const avgHeight = remainHeight / yCount;

  const xScale = avgWidth / sourceWidth;
  const yScale = avgHeight / sourceHeight;

  const resultScale = Math.min(xScale, yScale);

  const result = {
    resultScale,
    xCount,
    yCount
  };

  if (xCount === 1) {
    result.xOutPadding = (canvasWidth - (sourceWidth * resultScale)) / 2;
    result.xInPadding = 0;
  } else {
    result.xOutPadding = (canvasWidth - (sourceWidth * resultScale) * xCount - minPadding * (xCount - 1)) / 2;
    result.xInPadding = minPadding;
  }

  if (yCount === 1) {
    result.yOutPadding = (canvasHeight - (sourceHeight * resultScale)) / 2;
    result.yInPadding = 0;
  } else {
    result.yOutPadding = (canvasHeight - (sourceHeight * resultScale) * yCount - minPadding * (yCount - 1)) / 2;
    result.yInPadding = minPadding;
  }

  return result;
}

function calculateImageLayout(sourceWidth, sourceHeight, numImages, canvasWidth, canvasHeight, minPadding) {
  const layoutResults = [];

  for (let i = 1; i <= numImages; i++) {
    if (numImages % i !== 0) continue;

    const xCount = i;
    const yCount = numImages / i;
    const result = calculateScaleRatio(xCount, yCount, sourceWidth, sourceHeight, canvasWidth, canvasHeight, minPadding);
    layoutResults.push(result);
  }

  layoutResults.sort((a, b) => b.resultScale - a.resultScale);
  return layoutResults[0];
}

function getShadowExtents(blur, spread, offsetX, offsetY) {
  const extent = blur + spread;
  return {
    left: Math.max(0, extent - offsetX),
    right: Math.max(0, extent + offsetX),
    top: Math.max(0, extent - offsetY),
    bottom: Math.max(0, extent + offsetY)
  };
}

async function renderAllSets() {
  isRendering = true;
  startButton.attribute('disabled', true);

  for (let i = 0; i < config.sets.length; i++) {
    await renderSet(config.sets[i]);
    await sleep(400);
  }

  startButton.attribute('disabled', false);
  isRendering = false;
}

async function renderSet(setInfo) {
  const images = await Promise.all(
    setInfo.files.map(file => loadImageAsync(config.imageBasePath + file))
  );

  const drawWidth = config.targetWidth - config.outPadding * 2;
  const drawHeight = config.targetHeight - config.outPadding * 2;

  const shadowExtents = config.shadow.enabled
    ? getShadowExtents(config.shadow.blur, config.shadow.spread, config.shadow.offsetX, config.shadow.offsetY)
    : { left: 0, right: 0, top: 0, bottom: 0 };

  const sourceBorderWidth = config.border.enabled ? config.border.width : 0;
  const sourceRenderWidth = images[0].width + sourceBorderWidth * 2 + shadowExtents.left + shadowExtents.right;
  const sourceRenderHeight = images[0].height + sourceBorderWidth * 2 + shadowExtents.top + shadowExtents.bottom;

  const layoutSetting = calculateImageLayout(
    sourceRenderWidth,
    sourceRenderHeight,
    images.length,
    drawWidth,
    drawHeight,
    config.inMinPadding
  );

  background(config.bgColor);
  noStroke();

  for (let j = 0; j < images.length; j++) {
    const xIndex = j % layoutSetting.xCount;
    const yIndex = Math.floor(j / layoutSetting.xCount);

    const scale = layoutSetting.resultScale;
    const scaledBorderWidth = config.border.enabled ? Math.round(sourceBorderWidth * scale) : 0;
    const scaledShadow = {
      left: Math.round(shadowExtents.left * scale),
      right: Math.round(shadowExtents.right * scale),
      top: Math.round(shadowExtents.top * scale),
      bottom: Math.round(shadowExtents.bottom * scale)
    };

    const targetWidth = Math.floor(scale * images[j].width);
    const targetHeight = Math.floor(scale * images[j].height);

    const renderWidth = targetWidth + scaledBorderWidth * 2 + scaledShadow.left + scaledShadow.right;
    const renderHeight = targetHeight + scaledBorderWidth * 2 + scaledShadow.top + scaledShadow.bottom;

    const posX = config.outPadding + layoutSetting.xOutPadding + (layoutSetting.xInPadding + renderWidth) * xIndex;
    const posY = config.outPadding + layoutSetting.yOutPadding + (layoutSetting.yInPadding + renderHeight) * yIndex;

    const borderX = posX + scaledShadow.left;
    const borderY = posY + scaledShadow.top;
    const imageX = borderX + scaledBorderWidth;
    const imageY = borderY + scaledBorderWidth;

    if (config.shadow.enabled) {
      drawingContext.shadowColor = config.shadow.color;
      drawingContext.shadowBlur = Math.round(config.shadow.blur * scale);
      drawingContext.shadowOffsetX = Math.round(config.shadow.offsetX * scale);
      drawingContext.shadowOffsetY = Math.round(config.shadow.offsetY * scale);
    }

    if (config.border.enabled) {
      fill(config.border.color);
      rect(borderX, borderY, targetWidth + scaledBorderWidth * 2, targetHeight + scaledBorderWidth * 2);
    } else if (config.shadow.enabled) {
      fill(255, 0);
      rect(borderX, borderY, targetWidth, targetHeight);
    }

    if (config.shadow.enabled) {
      drawingContext.shadowColor = 'rgba(0, 0, 0, 0)';
      drawingContext.shadowBlur = 0;
      drawingContext.shadowOffsetX = 0;
      drawingContext.shadowOffsetY = 0;
    }

    image(images[j], imageX, imageY, targetWidth, targetHeight);
  }

  saveCanvas(`${setInfo.name}-composite`, 'png');
}
