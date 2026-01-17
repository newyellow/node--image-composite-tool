
function processFileName(_fileName) {
    let parts = _fileName.split('.');
    let extension = parts[parts.length - 1];

    let nameSplit = _fileName.split('-');
    let numberPart = nameSplit[1];
    let namePart = nameSplit[0];

    return {
        name: namePart,
        number: numberPart,
        extension: extension
    }
}

function calculateImageLayout(_sourceWidth, _sourceHeight, _numImages, _canvasWidth, _canvasHeight, _minPadding) {

    let layoutResults = [];

    // check all types
    for (let i = 1; i <= _numImages; i++) {
        let numPerRow = i;
        if (_numImages % i !== 0)
            continue;

        let xCount = numPerRow;
        let yCount = _numImages / numPerRow;

        let result = calculateScaleRatio(xCount, yCount, _sourceWidth, _sourceHeight, _canvasWidth, _canvasHeight, _minPadding);
        layoutResults.push(result);
        // layoutResults.push(calculateScaleRatio(xCount, yCount, _sourceWidth, _sourceHeight, _canvasWidth, _canvasHeight, _minPadding));
    }

    // large scale number in the front
    layoutResults.sort((a, b) => {
        return b.resultScale - a.resultScale;
    });

    return layoutResults[0];
}

function calculateScaleRatio(_xCount, _yCount, _sourceWidth, _sourceHeight, _canvasWidth, _canvasHeight, _minPadding) {
    let remainWidth = _canvasWidth - _minPadding * (_xCount - 1);
    let remainHeight = _canvasHeight - _minPadding * (_yCount - 1);

    let avgWidth = remainWidth / _xCount;
    let avgHeight = remainHeight / _yCount;

    let xScale = avgWidth / _sourceWidth;
    let yScale = avgHeight / _sourceHeight;

    console.log(`xCount: ${_xCount}, yCount: ${_yCount}`);
    console.log(`canvas: ${_canvasWidth} x ${_canvasHeight}`);
    console.log(`source: ${_sourceWidth} x ${_sourceHeight}`);
    console.log(xScale, yScale);

    let resultScale = Math.min(xScale, yScale);
    console.log(resultScale);

    let result = {};
    result.resultScale = resultScale;
    result.xCount = _xCount;
    result.yCount = _yCount;

    if (_xCount == 1) {
        result.xOutPadding = (_canvasWidth - (_sourceWidth * resultScale)) / 2;
        result.xInPadding = 0;
    }
    else {
        result.xOutPadding = (_canvasWidth - (_sourceWidth * resultScale) * _xCount - _minPadding * (_xCount - 1)) / 2;
        result.xInPadding = _minPadding;
    }

    if (_yCount == 1) {
        result.yOutPadding = (_canvasHeight - (_sourceHeight * resultScale)) / 2;
        result.yInPadding = 0;
    }
    else {
        result.yOutPadding = (_canvasHeight - (_sourceHeight * resultScale) * _yCount - _minPadding * (_yCount - 1)) / 2;
        result.yInPadding = _minPadding;
    }

    return result;
}

exports.processFileName = processFileName;
exports.calculateImageLayout = calculateImageLayout;