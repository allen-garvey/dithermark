import { createSharedArrayBuffer } from '../shared/polyfills.js';

/**
 * @typedef {Object} CanvasObject
 * @property {HTMLCanvasElement} canvas
 * @property {CanvasRenderingContext2D} context
 */

/**
 * @typedef {Object} Dimensions
 * @property {number} width
 * @property {number} height
 */

/**
 *
 * @param {CanvasObject} canvasObject
 * @returns {boolean}
 */
function areCanvasFiltersSupported(canvasObject) {
    return 'filter' in canvasObject.context;
}

/**
 * globalCompositeOperation from: https://developer.mozilla.org/en-US/docs/Web/API/CanvasRenderingContext2D/globalCompositeOperation
 *
 * test for support from: https://stackoverflow.com/questions/26123588/test-if-browser-supports-multiply-for-globalcompositeoperation-canvas-property
 *
 * @param {CanvasObject} canvasObject
 * @param {GlobalCompositeOperation} globalCompositeOperation
 * @returns {boolean}
 */
function isBlendModeSupported(canvasObject, globalCompositeOperation) {
    canvasObject.context.globalCompositeOperation = globalCompositeOperation;
    return (
        canvasObject.context.globalCompositeOperation ===
        globalCompositeOperation
    );
}

//alpha optimization based on: https://developer.mozilla.org/en-US/docs/Web/API/Canvas_API/Tutorial/Optimizing_canvas
/**
 *
 * @param {HTMLCanvasElement} canvas
 * @param {Object} contextOpts
 * @returns {CanvasObject}
 */
const createCanvas = (canvas = null, contextOpts = {}) => {
    canvas = canvas || document.createElement('canvas');
    return {
        canvas,
        context: canvas.getContext('2d', contextOpts),
    };
};

//premultipliedAlpha is from https://webglfundamentals.org/webgl/lessons/webgl-and-alpha.html
//used to fix semi-transparent pixels being weird colors
//can't use {premultipliedAlpha: false} since Safari has a bug when we try to merge webgl outline canvas with dither results when premultiplied alpha is false
//instead have to premultiply alpha when creating texture from image, as this should give the same results, and doesn't contain Safari bug
function createWebglCanvas(canvas = null) {
    canvas = canvas || document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    let maxTextureSize = 0;
    let supportsHighIntPrecision = false;
    let supportsHighFloatPrecision = false;
    if (gl) {
        maxTextureSize = gl.getParameter(gl.MAX_TEXTURE_SIZE);
        //high int precision required for arithmetic dithers
        const shaderIntPrecision = gl.getShaderPrecisionFormat(
            gl.FRAGMENT_SHADER,
            gl.HIGH_INT
        );
        supportsHighIntPrecision =
            shaderIntPrecision && shaderIntPrecision.rangeMax >= 30;

        //high float precision required for smoothing
        const shaderFloatPrecision = gl.getShaderPrecisionFormat(
            gl.FRAGMENT_SHADER,
            gl.HIGH_FLOAT
        );
        supportsHighFloatPrecision =
            shaderFloatPrecision && shaderFloatPrecision.precision >= 16;
    }
    return {
        canvas,
        gl,
        maxTextureSize,
        supportsHighIntPrecision,
        supportsHighFloatPrecision,
    };
}

// The source texture and drawing buffer must both fit the entire image.
function resizeWebgl({ canvas, gl, maxTextureSize }, { width, height }) {
    if (
        width > maxTextureSize ||
        height > maxTextureSize ||
        gl.isContextLost()
    ) {
        return false;
    }
    canvas.width = width;
    canvas.height = height;
    // Browsers can allocate a smaller buffer than the requested canvas size.
    return gl.drawingBufferWidth === width && gl.drawingBufferHeight === height;
}

// Context loss can silently discard draws or throw during shader setup,
// before the browser dispatches webglcontextlost.
function runWebgl(gl, render) {
    if (gl.isContextLost()) {
        return false;
    }
    try {
        render();
    } catch (error) {
        if (!gl.isContextLost()) {
            throw error;
        }
        return false;
    }
    return !gl.isContextLost();
}

//make sure to call context.beginPath() after clearing if using paths or rect()
//or canvas will not clear
//https://developer.mozilla.org/en-US/docs/Web/API/CanvasRenderingContext2D/clearRect
function clearCanvas(canvasObject) {
    canvasObject.context.clearRect(
        0,
        0,
        canvasObject.canvas.width,
        canvasObject.canvas.height
    );
}

export const fillCanvas = canvasObject => {
    canvasObject.context.fillStyle = 'black';
    canvasObject.context.fillRect(
        0,
        0,
        canvasObject.canvas.width,
        canvasObject.canvas.height
    );
};

//copies an image from source canvas to target canvas
//scale is percentage to resize image - 1 is 100 percent (unchanged)
//filters are css canvas filters string
//https://developer.mozilla.org/en-US/docs/Web/API/CanvasRenderingContext2D/filter
//make sure canvas filters are supported before using them
// padEven pads the output canvas if necessary to have even width and height pixel dimensions for video export
function copyCanvas(
    sourceCanvasObject,
    targetCanvasObject,
    scale = 1,
    filters = '',
    padEven = false
) {
    const sourceWidth = sourceCanvasObject.canvas.width;
    const sourceHeight = sourceCanvasObject.canvas.height;

    let scaledWidth = sourceWidth;
    let scaledHeight = sourceHeight;
    if (scale !== 1) {
        scaledWidth = Math.ceil(scaledWidth * scale);
        scaledHeight = Math.ceil(scaledHeight * scale);
    }
    // make sure output values are even if padEven is true
    // this is because video output requires image to have even dimensions
    let totalOutputWidth = scaledWidth;
    let totalOutputHeight = scaledHeight;
    // if we are adding padding, we need to draw padded areas black
    let drawBlack = false;
    if (padEven) {
        totalOutputWidth = Math.ceil(totalOutputWidth / 2) * 2;
        totalOutputHeight = Math.ceil(totalOutputHeight / 2) * 2;
        if (
            totalOutputWidth !== scaledWidth ||
            totalOutputHeight !== scaledHeight
        ) {
            drawBlack = true;
        }
    }

    targetCanvasObject.canvas.width = totalOutputWidth;
    targetCanvasObject.canvas.height = totalOutputHeight;

    //has to be done each time we scale the image, or it will be smoothed
    targetCanvasObject.context.webkitImageSmoothingEnabled = false;
    targetCanvasObject.context.imageSmoothingEnabled = false;

    if (filters) {
        targetCanvasObject.context.filter = filters;
    }

    if (drawBlack) {
        targetCanvasObject.context.fillStyle = 'black';
        targetCanvasObject.context.fillRect(
            0,
            0,
            totalOutputWidth,
            totalOutputHeight
        );
    }

    targetCanvasObject.context.drawImage(
        sourceCanvasObject.canvas,
        0,
        0,
        sourceWidth,
        sourceHeight,
        0,
        0,
        scaledWidth,
        scaledHeight
    );
}

//canvasLayer1 is merged on top of canvasLayer0
//canvases should be the same width and height, since we can't change them,
//since it would might clear them
//globalCompositeOperation from: https://developer.mozilla.org/en-US/docs/Web/API/CanvasRenderingContext2D/globalCompositeOperation
//otherwise known as blend mode
function mergeCanvases(
    canvasLayer1,
    canvasLayer0,
    secondLayerOpacity = 1,
    globalCompositeOperation = null
) {
    const context = canvasLayer0.context;
    context.globalAlpha = secondLayerOpacity;
    if (globalCompositeOperation) {
        context.globalCompositeOperation = globalCompositeOperation;
        context.drawImage(canvasLayer1.canvas, 0, 0);
        //reset to default
        resetBlendMode(canvasLayer0);
    } else {
        context.drawImage(canvasLayer1.canvas, 0, 0);
    }
    //reset alpha
    context.globalAlpha = 1;
}

//returns canvas blend mode to default value
function resetBlendMode(canvasObject) {
    canvasObject.context.globalCompositeOperation = 'source-over';
}

//based on: https://stackoverflow.com/questions/10100798/whats-the-most-straightforward-way-to-copy-an-arraybuffer-object
function createSharedImageBuffer(sourceCanvasObject) {
    const sourceWidth = sourceCanvasObject.canvas.width;
    const sourceHeight = sourceCanvasObject.canvas.height;
    const pixels = sourceCanvasObject.context.getImageData(
        0,
        0,
        sourceWidth,
        sourceHeight
    ).data;

    const buffer = createSharedArrayBuffer(pixels.length);
    //faster than for loop
    new Uint8ClampedArray(buffer).set(new Uint8ClampedArray(pixels.buffer));
    return buffer;
}

/**
 *
 * @param {CanvasObject} targetCanvasObject
 * @param {number} imageWidth
 * @param {number} imageHeight
 * @param {Uint8ClampedArray} pixels
 */
const loadPixels = (targetCanvasObject, imageWidth, imageHeight, pixels) => {
    const imageData = targetCanvasObject.context.createImageData(
        imageWidth,
        imageHeight
    );
    imageData.data.set(pixels);
    targetCanvasObject.context.putImageData(imageData, 0, 0);
};

/**
 *
 * @param {CanvasObject} canvasObject
 * @param {ImageBitmap|HTMLVideoElement} image
 * @param {Dimensions} dimensions
 * @param {number} scale percentage to resize image: 1 is 100 percent (unchanged)
 */
const initializeCanvasWithImage = (
    canvasObject,
    image,
    dimensions,
    scale = 1
) => {
    let scaledWidth = dimensions.width;
    let scaledHeight = dimensions.height;
    if (scale !== 1) {
        scaledWidth = Math.round(scaledWidth * scale);
        scaledHeight = Math.round(scaledHeight * scale);
    }
    canvasObject.canvas.width = scaledWidth;
    canvasObject.canvas.height = scaledHeight;
    canvasObject.context.drawImage(image, 0, 0, scaledWidth, scaledHeight);
};

export default {
    create: createCanvas,
    clear: clearCanvas,
    createWebgl: createWebglCanvas,
    resizeWebgl,
    runWebgl,
    copy: copyCanvas,
    merge: mergeCanvases,
    isBlendModeSupported,
    resetBlendMode,
    createSharedImageBuffer,
    initializeCanvasWithImage,
    loadPixels,
    areCanvasFiltersSupported,
};
