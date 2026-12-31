import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import Canvas from './canvas.js';

function createWebglCanvas(width, height) {
    return {
        canvas: { width: 300, height: 150 },
        maxTextureSize: 4096,
        gl: {
            isContextLost: () => false,
            drawingBufferWidth: width,
            drawingBufferHeight: height,
        },
    };
}

describe('resizeWebgl()', () => {
    it('allows the texture limit on each axis regardless of pixel count', () => {
        const webgl = createWebglCanvas(4096, 2048);
        const size = { width: 4096, height: 2048 };
        assert.equal(Canvas.resizeWebgl(webgl, size), true);
        assert.deepEqual(webgl.canvas, size);
    });

    it('skips a long, thin image and accepts a smaller image afterwards', () => {
        const webgl = createWebglCanvas(800, 600);
        for (const size of [
            { width: 4097, height: 10 },
            { width: 10, height: 4097 },
        ]) {
            assert.equal(Canvas.resizeWebgl(webgl, size), false);
            assert.deepEqual(webgl.canvas, { width: 300, height: 150 });
        }
        const smaller = { width: 800, height: 600 };
        assert.equal(Canvas.resizeWebgl(webgl, smaller), true);
    });

    it('rejects a lost context even before webglcontextlost fires', () => {
        const webgl = createWebglCanvas(300, 150);
        webgl.gl.isContextLost = () => true;
        const size = { width: 300, height: 150 };
        assert.equal(Canvas.resizeWebgl(webgl, size), false);
    });

    it('rejects a drawing buffer smaller than the requested canvas', () => {
        const size = { width: 900, height: 800 };
        for (const webgl of [
            createWebglCanvas(512, 800),
            createWebglCanvas(900, 512),
        ]) {
            assert.equal(Canvas.resizeWebgl(webgl, size), false);
        }
    });
});

describe('runWebgl()', () => {
    it('detects a silently discarded draw and skips subsequent draws', () => {
        let draws = 0;
        const gl = { isContextLost: () => draws >= 2 };
        const draw = () => draws++;
        assert.equal(Canvas.runWebgl(gl, draw), true);
        assert.equal(Canvas.runWebgl(gl, draw), false);
        assert.equal(Canvas.runWebgl(gl, draw), false);
        assert.equal(draws, 2);
    });

    it('only recovers from a thrown error when the context was lost', () => {
        let lost = false;
        const gl = { isContextLost: () => lost };
        const error = new Error('shader setup failed');
        const fail = () => {
            throw error;
        };
        assert.throws(() => Canvas.runWebgl(gl, fail), error);
        const loseContext = () => {
            lost = true;
            fail();
        };
        assert.equal(Canvas.runWebgl(gl, loseContext), false);
    });
});
