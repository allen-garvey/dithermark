<template>
    <div class="app-container" :class="{ [$style.imageLoaded]: isImageLoaded }">
        <alerts
            ref="alertsContainer"
            :is-webgl-enabled="isWebglEnabledSetting"
            :webgl-context-lost="webglContextLost"
            :is-webgl-canvas-ready="isWebglCanvasReady"
            :loaded-image="loadedImage"
        />
        <hint-container
            :image-opened="loadImage"
            :open-image-error="onOpenImageError"
            v-if="!isImageLoaded"
        />
        <div :class="$style.controls">
            <div ref="controlsContainer" :class="$style.controlsContainer">
                <batch-convert-overlay
                    v-if="isBatchConverting"
                    :batch-convert-state="batchConvertState"
                    :current-file-name="loadedImage.fileName"
                    :batch-images-left="batchImageQueue.length"
                    :batch-image-count="batchImageCount"
                    :video-convert-percentage="videoConvertPercentage"
                />
                <div
                    :class="{ 'no-image': !isImageLoaded }"
                    class="global-controls-panel controls-panel"
                    v-show="!isBatchConverting"
                >
                    <tabs
                        :activeTabIndex="activeControlsTab"
                        :tabs="globalControlsTabs"
                    />
                    <!-- Global controls tabs bodies -->
                    <!-- Open tab -->
                    <open-tab
                        v-model:openFileMode="openFileMode"
                        v-model:videoFile="videoFile"
                        v-model:videoDimensions="videoDimensions"
                        v-model:videoDuration="videoDuration"
                        :image-opened="loadImage"
                        :open-image-error="onOpenImageError"
                        :request-modal="showModalPrompt"
                        :getMediabunnyReady="getMediabunnyReady"
                        v-show="activeControlsTab === 0"
                        ref="openTab"
                    />
                    <!-- Image tab -->
                    <div v-show="activeControlsTab === 1">
                        <div class="controls-tab-container">
                            <div>
                                <checkbox
                                    label="Show source image"
                                    tooltip="Display the original image next to the dithered image"
                                    v-model="showOriginalImage"
                                />
                            </div>
                            <fieldset>
                                <legend>
                                    Filters <small>(pre dither)</small>
                                </legend>
                                <div class="spread-content">
                                    <label class="label label-align">
                                        <span>Pixelate</span>
                                        <select
                                            v-model.number="
                                                selectedPixelateImageZoom
                                            "
                                        >
                                            <option
                                                v-for="(
                                                    pixelateZoom, index
                                                ) in pixelateImageZooms"
                                                :value="index"
                                                :key="index"
                                            >
                                                {{
                                                    imageFilterSteppedDropdownOption(
                                                        index
                                                    )
                                                }}
                                            </option>
                                        </select>
                                    </label>
                                    <cycle-property-list
                                        model-name="pixelation value"
                                        v-model="selectedPixelateImageZoom"
                                        :array-length="
                                            pixelateImageZooms.length
                                        "
                                    />
                                </div>
                                <div
                                    class="spread-content"
                                    v-if="areCanvasFiltersEnabled"
                                >
                                    <label class="label label-align"
                                        ><span>Brightness</span>
                                        <select
                                            v-model.number="
                                                selectedImageBrightnessIndex
                                            "
                                        >
                                            <option
                                                v-for="(
                                                    percentage, index
                                                ) in canvasFilterValues"
                                                :value="index"
                                                :key="index"
                                            >
                                                {{ `${percentage}%` }}
                                            </option>
                                        </select>
                                    </label>
                                    <cycle-property-list
                                        model-name="brightness percentage"
                                        v-model="selectedImageBrightnessIndex"
                                        :array-length="
                                            canvasFilterValues.length
                                        "
                                    />
                                </div>
                                <div
                                    class="spread-content"
                                    v-if="areCanvasFiltersEnabled"
                                >
                                    <label class="label label-align">
                                        <span>Contrast</span>
                                        <select
                                            v-model.number="
                                                selectedImageContrastIndex
                                            "
                                        >
                                            <option
                                                v-for="(
                                                    percentage, index
                                                ) in canvasFilterValues"
                                                :value="index"
                                                :key="index"
                                            >
                                                {{ `${percentage}%` }}
                                            </option>
                                        </select>
                                    </label>
                                    <cycle-property-list
                                        model-name="contrast percentage"
                                        v-model="selectedImageContrastIndex"
                                        :array-length="
                                            canvasFilterValues.length
                                        "
                                    />
                                </div>
                                <div
                                    class="spread-content"
                                    v-if="areCanvasFiltersEnabled"
                                >
                                    <label class="label label-align">
                                        <span>Saturation</span>
                                        <select
                                            v-model.number="
                                                selectedImageSaturationIndex
                                            "
                                        >
                                            <option
                                                v-for="(
                                                    percentage, index
                                                ) in canvasFilterValues"
                                                :value="index"
                                                :key="index"
                                            >
                                                {{ `${percentage}%` }}
                                            </option>
                                        </select>
                                    </label>
                                    <cycle-property-list
                                        model-name="saturation percentage"
                                        v-model="selectedImageSaturationIndex"
                                        :array-length="
                                            canvasFilterValues.length
                                        "
                                    />
                                </div>
                                <div
                                    class="spread-content"
                                    v-if="areCanvasFiltersEnabled"
                                >
                                    <label class="label label-align">
                                        <span>Hue rotation</span>
                                        <input
                                            type="range"
                                            list="hue-rotation-tickmarks"
                                            v-model.number="hueRotationValue"
                                            step="1"
                                            min="0"
                                            max="359"
                                        />
                                    </label>
                                    <input
                                        type="number"
                                        v-model.number="hueRotationValue"
                                        step="1"
                                        min="0"
                                        max="359"
                                    />
                                    <datalist id="hue-rotation-tickmarks">
                                        <option
                                            v-for="i in 12"
                                            :value="(i - 1) * 30"
                                            :key="i"
                                        />
                                    </datalist>
                                </div>
                                <div
                                    class="spread-content"
                                    v-if="isWebglEnabled"
                                >
                                    <label class="label label-align">
                                        <span>Denoise</span>

                                        <select
                                            v-model.number="
                                                selectedBilateralFilterValueBefore
                                            "
                                        >
                                            <option
                                                v-for="(
                                                    value, index
                                                ) in bilateralFilterValues"
                                                :value="index"
                                                :key="index"
                                            >
                                                {{
                                                    imageFilterSteppedDropdownOption(
                                                        index
                                                    )
                                                }}
                                            </option>
                                        </select>
                                    </label>
                                    <cycle-property-list
                                        model-name="bilateral filter amount"
                                        v-model="
                                            selectedBilateralFilterValueBefore
                                        "
                                        :array-length="
                                            bilateralFilterValues.length
                                        "
                                    />
                                </div>
                                <div
                                    class="inline-controls"
                                    v-if="isWebglEnabled"
                                >
                                    <span class="label label-align">
                                        <span>Sharpen</span>
                                    </span>
                                    <div class="inline-controls-controls">
                                        <label class="label">
                                            <span>Strength</span>
                                            <input
                                                :class="$style.numberInput"
                                                type="number"
                                                min="0"
                                                step="1"
                                                v-model.number="
                                                    unsharpMaskStrength
                                                "
                                                :disabled="
                                                    !isUnsharpMaskRadiusEnabled
                                                "
                                            />
                                        </label>
                                        <label class="label">
                                            <span>Radius</span>
                                            <input
                                                :class="$style.numberInput"
                                                type="number"
                                                min="1"
                                                step="1"
                                                v-model.number="
                                                    unsharpMaskRadius
                                                "
                                                :disabled="
                                                    !isUnsharpMaskStrengthEnabled
                                                "
                                            />
                                        </label>
                                    </div>
                                </div>
                                <div
                                    class="spread-content"
                                    v-if="isSmoothingEnabled"
                                >
                                    <label class="label label-align">
                                        <span>Smooth</span>
                                        <select
                                            v-model.number="
                                                selectedImageSmoothingRadiusBefore
                                            "
                                        >
                                            <option
                                                v-for="(
                                                    smoothingValue, index
                                                ) in imageSmoothingValues"
                                                :value="index"
                                                :key="index"
                                            >
                                                {{
                                                    imageFilterSteppedDropdownOption(
                                                        smoothingValue
                                                    )
                                                }}
                                            </option>
                                        </select>
                                    </label>
                                    <cycle-property-list
                                        model-name="smoothing value"
                                        v-model="
                                            selectedImageSmoothingRadiusBefore
                                        "
                                        :array-length="
                                            imageSmoothingValues.length
                                        "
                                    />
                                </div>
                            </fieldset>
                            <fieldset v-if="isWebglEnabled">
                                <legend>
                                    Filters <small>(post dither)</small>
                                </legend>
                                <div class="spread-content">
                                    <label class="label label-align">
                                        <span>Denoise</span>
                                        <select
                                            v-model.number="
                                                selectedBilateralFilterValueAfter
                                            "
                                        >
                                            <option
                                                v-for="(
                                                    value, index
                                                ) in bilateralFilterValues"
                                                :value="index"
                                                :key="index"
                                            >
                                                {{
                                                    imageFilterSteppedDropdownOption(
                                                        index
                                                    )
                                                }}
                                            </option>
                                        </select>
                                    </label>
                                    <cycle-property-list
                                        model-name="bilateral filter amount"
                                        v-model="
                                            selectedBilateralFilterValueAfter
                                        "
                                        :array-length="
                                            bilateralFilterValues.length
                                        "
                                    />
                                </div>
                                <div
                                    class="spread-content"
                                    v-if="isSmoothingEnabled"
                                >
                                    <label class="label label-align">
                                        <span>Smooth</span>

                                        <select
                                            v-model.number="
                                                selectedImageSmoothingRadiusAfter
                                            "
                                        >
                                            <option
                                                v-for="(
                                                    smoothingValue, index
                                                ) in imageSmoothingValues"
                                                :value="index"
                                                :key="index"
                                            >
                                                {{
                                                    imageFilterSteppedDropdownOption(
                                                        smoothingValue
                                                    )
                                                }}
                                            </option>
                                        </select>
                                    </label>
                                    <cycle-property-list
                                        model-name="smoothing value"
                                        v-model="
                                            selectedImageSmoothingRadiusAfter
                                        "
                                        :array-length="
                                            imageSmoothingValues.length
                                        "
                                    />
                                </div>
                            </fieldset>
                            <outline-filters-controls
                                ref="outlineFilterControls"
                                :display-image="zoomImage"
                                :is-image-outline-filter-enabled="
                                    isImageOutlineFilterEnabled
                                "
                                :is-color-picker-live-preview-enabled="
                                    isColorPickerLivePreviewEnabled
                                "
                                :request-outline-display="
                                    onOutlineFilterDisplayRequested
                                "
                                :request-resources-for-outline="
                                    onResourcesForOutlineFilterRequested
                                "
                            />
                        </div>
                    </div>
                    <!-- Settings tab -->
                    <div v-show="activeControlsTab === 2">
                        <settings-tab
                            :is-webgl-supported="isWebglSupported"
                            :editor-themes="editorThemes"
                            v-model:current-editor-theme-index="
                                currentEditorThemeIndex
                            "
                            v-model:is-live-preview-enabled="
                                isLivePreviewEnabled
                            "
                            v-model:is-color-picker-live-preview-enabled-setting="
                                isColorPickerLivePreviewEnabledSetting
                            "
                            v-model:automatically-resize-large-images="
                                automaticallyResizeLargeImages
                            "
                            v-model:is-webgl-enabled="isWebglEnabledSetting"
                        />
                    </div>
                    <!-- Export tab -->
                    <export-tab
                        v-model:shouldUpsample="shouldUpsample"
                        :openFileMode="openFileMode"
                        :source-file-name="exportFileNameSource"
                        :save-requested="onSaveRequested"
                        :videoExportRequested="onVideoExportRequested"
                        :is-image-pixelated="isImagePixelated"
                        :automaticallyResizeLargeImages="
                            automaticallyResizeLargeImages
                        "
                        :onSubmitBatchConvertImages="loadBatchImages"
                        :isMediabunnyReady="!!mediabunny"
                        :isBatchConverting="isBatchConverting"
                        :videoCodecs="videoCodecs"
                        :getMediabunnyReady="getMediabunnyReady"
                        v-show="activeControlsTab === 3"
                        ref="exportTab"
                    />
                </div>
                <div
                    class="super-dither-controls-container"
                    v-show="isImageLoaded && !isBatchConverting"
                >
                    <tabs
                        :activeTabIndex="activeDitherComponentId"
                        :tabs="ditherTabs"
                    />
                    <div
                        v-show="activeDitherComponentId === bwDitherComponentId"
                    >
                        <bw-dither-section
                            ref="bwDitherSection"
                            @request-worker="onWorkerRequested"
                            :request-canvases="
                                requestPermissionCallbackBuilder(
                                    bwDitherComponentId,
                                    onCanvasesRequested
                                )
                            "
                            :request-display-transformed-image="
                                requestPermissionCallbackBuilder(
                                    bwDitherComponentId,
                                    onRequestDisplayTransformedImage
                                )
                            "
                            :is-webgl-enabled="isWebglEnabled"
                            :is-live-preview-enabled="
                                isLivePreviewEnabled || isBatchConverting
                            "
                            :is-color-picker-live-preview-enabled="
                                isColorPickerLivePreviewEnabled
                            "
                            :isWebglHighIntPrecisionSupported="
                                isWebglHighIntPrecisionSupported
                            "
                        />
                    </div>
                    <div
                        v-show="
                            activeDitherComponentId === colorDitherComponentId
                        "
                    >
                        <color-dither-section
                            ref="colorDitherSection"
                            @request-worker="onWorkerRequested"
                            :request-canvases="
                                requestPermissionCallbackBuilder(
                                    colorDitherComponentId,
                                    onCanvasesRequested
                                )
                            "
                            :request-display-transformed-image="
                                requestPermissionCallbackBuilder(
                                    colorDitherComponentId,
                                    onRequestDisplayTransformedImage
                                )
                            "
                            :is-webgl-enabled="isWebglEnabled"
                            :is-live-preview-enabled="
                                isLivePreviewEnabled || isBatchConverting
                            "
                            :is-color-picker-live-preview-enabled="
                                isColorPickerLivePreviewEnabled
                            "
                            @request-modal-prompt="showModalPrompt"
                            :isWebglHighIntPrecisionSupported="
                                isWebglHighIntPrecisionSupported
                            "
                        />
                    </div>
                </div>
            </div>
            <zoom-bar
                ref="zoomBar"
                v-show="isImageLoaded && !isBatchConverting"
                :show-original-image="showOriginalImage"
                :zoom-changed="zoomImage"
                :request-dimensions-for-zoom-fit="
                    onDimensionsRequestedForZoomFit
                "
            />
        </div>
        <!-- //if unsplash-attribution component is not in extra div, it breaks dithering for some reason -->
        <div ref="unsplashAttributionContainer">
            <unsplash-attribution
                v-if="loadedImage && loadedImage.unsplash"
                :unsplash-info="loadedImage.unsplash"
            />
        </div>
        <image-canvas-supercontainer
            :showOriginalImage="showOriginalImage"
            v-show="isImageLoaded"
            ref="imageCanvasSupercontainer"
        />
        <modal-prompt ref="modalPromptComponent" />
    </div>
</template>

<style lang="scss" module>
.imageLoaded {
    padding-bottom: 154px;
}

.controls {
    display: flex;
    flex-direction: column;
    //22px to account for vertical scrollbar width
    max-width: calc(100vw - 22px);

    &,
    & > * {
        box-sizing: border-box;
    }
}

.controlsContainer {
    position: relative;
    @include mixins.background_color_transition;
    width: variables.$mobile_controls_width;
    max-width: 100%;
    padding: 0 variables.$global_horizontal_padding;
}

.numberInput {
    width: 3em;
}

//styles for desktop
@include mixins.pinned_controls_mq {
    .controls {
        align-items: center;
    }

    .controlsContainer {
        position: fixed;
        z-index: 11;
        display: block;
        background-color: var(--pinned-controls-bg-color);
        max-width: 100%;
        max-height: 100%;
        top: 0;
        right: 0;
        overflow-y: scroll;
        box-sizing: border-box;
        width: variables.$pinned_dither_controls_width;
        padding: 0;
    }
}

//otherwise will overlap chrome scrollbars
@media all and (display-mode: fullscreen) {
    .controlsContainer {
        bottom: variables.$chrome_fullscreen_horizontal_scrollbar_height;

        body:-moz-full-screen & {
            bottom: 0;
        }
    }
}
</style>

<script>
/*
 ******************** Canvas Layers ******************************************
 *  saveImageCanvas: used when saving image, so pixelated images are scaled correctly
 *  originalImageCanvas: original non-pixelated image loaded by user
 *  sourceCanvas: pixelated-image used as source to dithers
 *  transformCanvas: output from dither
 *  outlineFilterCanvas: saves merged output of image outline filter and transform canvas; used instead of transform canvas when outline filter is active
 *  transformCanvasWebgl: output from webgl, copied to transformCanvas because otherwise chrome will freak out when we change tabs
 *  ditherOutputCanvas: saves output from dither, before post dither filters
 * sourceCanvasOutput: original image as displayed to the user, after zoomed and pixelated
 * transformCanvasOutput: output from dither as shown to user, after zoom
 */
import { nextTick } from 'vue';

import UserSettings from '../user-settings.js';
import Canvas, { fillCanvas } from '../canvas.js';
import WorkerHeaders from '../../shared/worker-headers.js';
import WorkerUtil from '../worker-util.js';
import WebGl from '../webgl/webgl.js';
import EditorThemes, {
    DEFAULT_EDITOR_THEME_KEY,
} from '../models/editor-themes.js';
import WebGlSmoothing from '../webgl/webgl-smoothing.js';
import WebGlBilateralFilter from '../webgl/webgl-bilateral-filter.js';
import WebGlCanvasFilters from '../webgl/webgl-canvas-filters.js';
import { webglUnsharpMask } from '../webgl/webgl-unsharp-mask.js';
import ImageFiltersModel from '../models/image-filters.js';
import { getGlobalTabs } from '../models/global-tabs.js';
import { getDitherTabs } from '../models/dither-tabs.js';
import { getSupportedVideoCodecs } from '../models/mediabunny.js';
import Fs, { downloadVideo } from '../fs.js';
import { sleep } from '../util.js';

import CyclePropertyList from './cycle-property-list.vue';
import HintContainer from './hint-container.vue';
import Alerts from './alerts.vue';
import ExportTab from './export-tab.vue';
import OpenTab from './open-tab.vue';
import OutlineFiltersControls from './outline-filters-controls.vue';
import UnsplashAttribution from './unsplash-attribution.vue';
import ZoomBar from './zoom-bar.vue';
import ModalPrompt from './modal-prompt.vue';
import BwDitherSection from './bw-dither.vue';
import ColorDitherSection from './color-dither.vue';
import Tabs from './tabs.vue';
import ImageCanvasSupercontainer from './image-canvas-supercontainer.vue';
import SettingsTab from './settings-tab.vue';
import BatchConvertOverlay from './batch-convert-overlay.vue';
import Checkbox from './checkbox.vue';
import {
    BATCH_IMAGE_MODE_EXPORT_IMAGES,
    BATCH_IMAGE_MODE_EXPORT_VIDEO,
    BATCH_IMAGE_MODE_VIDEO_TO_VIDEO,
} from '../models/batch-export-modes.js';
import { BATCH_CONVERT_STATE } from '../models/batch-convert-states.js';

//webworker stuff
let imageId = 0;
let ditherWorkers;

//canvases
let sourceCanvas;
let originalImageCanvas;
let transformCanvas;
let ditherOutputCanvas;
let transformCanvasWebGl;
let sourceCanvasOutput;
let transformCanvasOutput;
let videoFrameOutputCanvas;

let sourceWebglTexture;
let ditherOutputWebglTexture;

//used to keep track of which tabs have loaded a new image to them, after an image is loaded
//this is because originally, only the active tab when an image is loaded will register it as new
const tabsThatHaveSeenImageSet = new Set();

export default {
    components: {
        CyclePropertyList,
        HintContainer,
        Alerts,
        ExportTab,
        OpenTab,
        OutlineFiltersControls,
        UnsplashAttribution,
        ZoomBar,
        ModalPrompt,
        BwDitherSection,
        ColorDitherSection,
        Tabs,
        ImageCanvasSupercontainer,
        SettingsTab,
        BatchConvertOverlay,
        Checkbox,
    },
    created() {
        WorkerUtil.getDitherWorkers().then(workers => {
            ditherWorkers = workers;
            ditherWorkers.forEach(ditherWorker => {
                ditherWorker.onmessage = this.workerMessageReceivedDispatcher;
            });
        });
        originalImageCanvas = Canvas.create();
        sourceCanvas = Canvas.create(null, { willReadFrequently: true });
        transformCanvas = Canvas.create();
        transformCanvasWebGl = Canvas.createWebgl();
        ditherOutputCanvas = Canvas.create();
        videoFrameOutputCanvas = Canvas.create();
        this.areCanvasFiltersSupported =
            Canvas.areCanvasFiltersSupported(originalImageCanvas);
        //check for webgl support
        if (transformCanvasWebGl.gl) {
            transformCanvasWebGl.canvas.addEventListener(
                'webglcontextlost',
                this.onWebglContextLost,
                { once: true }
            );
            this.isWebglHighpFloatSupported =
                transformCanvasWebGl.supportsHighFloatPrecision;
            this.isWebglHighIntPrecisionSupported =
                transformCanvasWebGl.supportsHighIntPrecision;
        }
    },
    mounted() {
        const refs = this.$refs;
        sourceCanvasOutput = Canvas.create(
            refs.imageCanvasSupercontainer.sourceCanvasOutput
        );
        transformCanvasOutput = Canvas.create(
            refs.imageCanvasSupercontainer.transformCanvasOutput
        );

        //load global settings
        const globalSettings = UserSettings.getGlobalSettings(
            this.areControlsPinned()
        );
        this.currentEditorThemeIndex = EditorThemes.indexForKey(
            this.editorThemes,
            globalSettings.editorThemeKey
        );
        this.showOriginalImage = globalSettings.showOriginalImage;
        this.isLivePreviewEnabled = globalSettings.isLivePreviewEnabled;
        this.isColorPickerLivePreviewEnabledSetting =
            globalSettings.isColorPickerLivePreviewEnabled;
        this.automaticallyResizeLargeImages =
            globalSettings.automaticallyResizeLargeImages;
        this.isWebglEnabledSetting = globalSettings.isWebglEnabled;

        //should be last statement of mounted function
        this.finishedInitialization = true;
    },
    data() {
        return {
            bwDitherComponentId: 0,
            colorDitherComponentId: 1,
            activeDitherComponentId: 1,
            activeControlsTab: 0,
            openFileMode: -1,
            videoFile: null,
            videoDimensions: null,
            videoDuration: 0,
            //loadedImage has properties: width, height, fileName, and optionally unsplash info
            loadedImage: null,
            /**
             * Batch convert
             */
            batchImageQueue: [],
            batchImageCount: 0,
            batchImageMode: BATCH_IMAGE_MODE_EXPORT_IMAGES,
            batchConvertState: BATCH_CONVERT_STATE.NONE,
            videoConvertPercentage: 0,
            mediabunny: null,
            hasRequestedMediabunny: false,
            mediabunnySampleResolver: null,
            mediabunnyVideoOutput: null,
            mediabunnyVideoSource: null,
            videoFrameDuration: 0,
            videoCodecs: [],
            /**
             * Color picker
             */
            isLivePreviewEnabled: true,
            isColorPickerLivePreviewEnabledSetting: false,
            automaticallyResizeLargeImages: true,
            /**
             * Webgl
             */
            isWebglEnabledSetting: false,
            webglContextLost: false,
            isWebglCanvasReady: true,
            isWebglHighpFloatSupported: false,
            isWebglHighIntPrecisionSupported: false,
            /**
             * Export settings
             */
            exportFileNameSource: '',
            shouldUpsample: true,
            /**
             * Filters
             */
            //pixelation
            selectedPixelateImageZoom: 0,
            //smoothing
            imageSmoothingValues: ImageFiltersModel.smoothingValues,
            selectedImageSmoothingRadiusBefore: 0,
            selectedImageSmoothingRadiusAfter: 0,
            //bilateral filter
            bilateralFilterValues: ImageFiltersModel.bilateralFilterValues,
            selectedBilateralFilterValueBefore: 0,
            selectedBilateralFilterValueAfter: 0,
            //unsharp mask
            unsharpMaskStrength: 0,
            unsharpMaskRadius: 1,
            //pre dither filters
            canvasFilterValues: ImageFiltersModel.canvasFilterValues,
            selectedImageSaturationIndex:
                ImageFiltersModel.canvasFilterValuesDefaultIndex,
            selectedImageContrastIndex:
                ImageFiltersModel.canvasFilterValuesDefaultIndex,
            selectedImageBrightnessIndex:
                ImageFiltersModel.canvasFilterValuesDefaultIndex,
            hueRotationValue: 0,
            areCanvasFiltersSupported: false, //required for increasing image contrast and saturation
            //user settings
            showOriginalImage: true,
            editorThemes: EditorThemes.get(),
            currentEditorThemeIndex: 0,
            //used so we know when component is done initializing,
            //so we don't do any spurious saving of global setting changes
            //done by initialization rather than user
            finishedInitialization: false,
        };
    },
    computed: {
        /**
         * Batch convert
         */
        isBatchConverting() {
            return this.batchConvertState !== BATCH_CONVERT_STATE.NONE;
        },
        /**
         * Tabs
         */
        globalControlsTabs() {
            const clicked = tabIndex => (this.activeControlsTab = tabIndex);

            return getGlobalTabs(this.isImageLoaded, clicked);
        },
        ditherTabs() {
            return getDitherTabs(this.loadDitherTab);
        },
        //the source canvas for transformed (dithered and filtered image)
        //before zoom
        transformedSourceCanvas() {
            if (this.$refs.outlineFilterControls.isImageOutlineFilterActive) {
                return this.$refs.outlineFilterControls.getCanvas();
            }
            return transformCanvas;
        },
        isColorPickerLivePreviewEnabled() {
            return (
                this.isLivePreviewEnabled &&
                this.isColorPickerLivePreviewEnabledSetting
            );
        },
        isImageLoaded() {
            return this.loadedImage != null;
        },
        isWebglSupported() {
            return !!transformCanvasWebGl.gl && !this.webglContextLost;
        },
        isWebglEnabled() {
            return (
                this.isWebglEnabledSetting &&
                this.isWebglSupported &&
                this.isWebglCanvasReady
            );
        },
        imageHeader() {
            if (!this.isImageLoaded) {
                return null;
            }
            let width = Math.ceil(
                this.loadedImage.width * (this.pixelateImageZoom / 100)
            );
            let height = Math.ceil(
                this.loadedImage.height * (this.pixelateImageZoom / 100)
            );
            return {
                width: width,
                height: height,
                //filter values are used for color dither for optimize palette results caching
                //doesn't need the value of image smoothing after, since this happens after the dither completes
                pixelation: this.selectedPixelateImageZoom,
                contrast: this.selectedImageContrastIndex,
                saturation: this.selectedImageSaturationIndex,
                smoothing: this.selectedImageSmoothingRadiusBefore,
            };
        },
        activeDitherSection() {
            if (this.activeDitherComponentId === this.bwDitherComponentId) {
                return this.$refs.bwDitherSection;
            }
            return this.$refs.colorDitherSection;
        },
        pixelateImageZooms() {
            const dimensions = this.isImageLoaded
                ? this.loadedImage.height * this.loadedImage.width
                : 0;
            return ImageFiltersModel.pixelationValues(dimensions);
        },
        pixelateImageZoom() {
            return this.pixelateImageZooms[this.selectedPixelateImageZoom];
        },
        isImagePixelated() {
            return this.pixelateImageZoom !== 100;
        },
        /**
         * Image filters stuff
         */
        isImageOutlineFilterEnabled() {
            //only enabled for color dither
            return (
                this.isImageLoaded &&
                this.isWebglEnabled &&
                this.activeDitherComponentId === 1
            );
        },
        imageFiltersRaw() {
            const filters = {};
            const contrast =
                this.canvasFilterValues[this.selectedImageContrastIndex];
            const saturation =
                this.canvasFilterValues[this.selectedImageSaturationIndex];
            const brightness =
                this.canvasFilterValues[this.selectedImageBrightnessIndex];
            const hue = Math.floor(this.hueRotationValue);
            //100% is unchanged
            if (contrast !== 100) {
                filters['contrast'] = contrast;
            }
            if (saturation !== 100) {
                filters['saturation'] = saturation;
            }
            if (brightness !== 100) {
                filters['brightness'] = brightness;
            }
            if (hue > 0 && hue < 360) {
                filters['hue'] = hue;
            }
            return filters;
        },
        imageFilters() {
            const filtersRaw = this.imageFiltersRaw;
            const filters = [];
            if ('contrast' in filtersRaw) {
                filters.push(`contrast(${filtersRaw.contrast}%)`);
            }
            if ('saturation' in filtersRaw) {
                filters.push(`saturate(${filtersRaw.saturation}%)`);
            }
            if ('brightness' in filtersRaw) {
                filters.push(`brightness(${filtersRaw.brightness}%)`);
            }
            if ('hue' in filtersRaw) {
                filters.push(`hue-rotate(${filtersRaw.hue}deg)`);
            }
            return filters.join(' ');
        },
        isSmoothingEnabled() {
            return this.isWebglEnabled && this.isWebglHighpFloatSupported;
        },
        areCanvasFiltersEnabled() {
            return this.areCanvasFiltersSupported || this.isWebglEnabled;
        },
        isUnsharpMaskStrengthEnabled() {
            // testing greater than 0 also ensures it is not NaN
            return this.unsharpMaskStrength > 0;
        },
        isUnsharpMaskRadiusEnabled() {
            // testing greater than 0 also ensures it is not NaN
            return this.unsharpMaskRadius > 0;
        },
        serializedGlobalSettings() {
            const editorThemeKey =
                this.currentEditorThemeIndex === null
                    ? DEFAULT_EDITOR_THEME_KEY
                    : this.editorThemes[this.currentEditorThemeIndex].key;

            return {
                editorThemeKey,
                isWebglEnabled: this.isWebglEnabledSetting,
                isLivePreviewEnabled: this.isLivePreviewEnabled,
                isColorPickerLivePreviewEnabled:
                    this.isColorPickerLivePreviewEnabledSetting,
                automaticallyResizeLargeImages:
                    this.automaticallyResizeLargeImages,
                showOriginalImage: this.showOriginalImage,
            };
        },
    },
    watch: {
        currentEditorThemeIndex(newThemeIndex, oldThemeIndex) {
            const classList = document.documentElement.classList;
            //need this for firefox full screen mode to work
            const classList2 = document.body.classList;
            //this will be null on original page load
            if (oldThemeIndex !== null) {
                const oldThemeClass =
                    this.editorThemes[oldThemeIndex].className;
                classList.remove(oldThemeClass);
                classList2.remove(oldThemeClass);
            }
            const newThemeClass = this.editorThemes[newThemeIndex].className;
            classList.add(newThemeClass);
            classList2.add(newThemeClass);
        },
        serializedGlobalSettings(newValue) {
            if (this.finishedInitialization) {
                UserSettings.saveGlobalSettings(newValue);
            }
        },
        isWebglEnabledSetting() {
            if (this.isImageLoaded) {
                this.imageFiltersBeforeDitherChanged();
            }
        },
        pixelateImageZoom(newValue, oldValue) {
            if (newValue !== oldValue) {
                this.imageFiltersBeforeDitherChanged();
            }
        },
        imageFilters() {
            if (this.isImageLoaded) {
                this.imageFiltersBeforeDitherChanged();
            }
        },
        selectedBilateralFilterValueBefore(newValue, oldValue) {
            if (this.isImageLoaded && newValue !== oldValue) {
                this.imageFiltersBeforeDitherChanged();
            }
        },
        unsharpMaskStrength(newValue, oldValue) {
            if (this.isImageLoaded && newValue !== oldValue) {
                this.imageFiltersBeforeDitherChanged();
            }
        },
        unsharpMaskRadius(newValue, oldValue) {
            if (this.isImageLoaded && newValue !== oldValue) {
                this.imageFiltersBeforeDitherChanged();
            }
        },
        selectedBilateralFilterValueAfter: function (newValue, oldValue) {
            if (this.isImageLoaded && newValue !== oldValue) {
                this.imageFiltersAfterDitherChanged();
            }
        },
        selectedImageSmoothingRadiusBefore(newValue, oldValue) {
            if (this.isImageLoaded && newValue !== oldValue) {
                this.imageFiltersBeforeDitherChanged();
            }
        },
        selectedImageSmoothingRadiusAfter(newValue, oldValue) {
            if (this.isImageLoaded && newValue !== oldValue) {
                this.imageFiltersAfterDitherChanged();
            }
        },
    },
    methods: {
        /*
         * Tabs
         */
        loadDitherTab(componentId) {
            if (componentId === this.activeDitherComponentId) {
                return;
            }
            this.activeDitherComponentId = componentId;
            if (this.isImageLoaded) {
                const hasSeenImage = tabsThatHaveSeenImageSet.has(
                    this.activeDitherComponentId
                );
                tabsThatHaveSeenImageSet.add(this.activeDitherComponentId);
                this.activeDitherSection.imageLoaded(
                    this.imageHeader,
                    !hasSeenImage
                );
            }
        },
        /*
         * Loading and saving image stuff
         */
        onSaveRequested(exportCanvas, padEven = false) {
            //scale canvas if pixelated
            const scale =
                this.isImagePixelated && this.shouldUpsample
                    ? 100 / this.pixelateImageZoom
                    : 1;
            //while technicaly we can just use transformedSourceCanvas directly if there is no pixelation
            //it makes the logic for clearing the canvas in export component easier
            //since we don't need to check if we are using transform canvas directly
            Canvas.copy(
                this.transformedSourceCanvas,
                exportCanvas,
                scale,
                '',
                padEven
            );

            return this.loadedImage.unsplash;
        },
        /**
         * @param {string} outputFilename
         * @param {number | undefined} outputFps
         * @param {string} codec
         * @param {string} videoQuality
         */
        onVideoExportRequested(outputFilename, outputFps, codec, videoQuality) {
            this.batchConvertState =
                BATCH_CONVERT_STATE.MEDIABUNNY_PROCESS_FRAMES;
            this.batchImageMode = BATCH_IMAGE_MODE_VIDEO_TO_VIDEO;
            this.videoConvertPercentage = 0;

            const videoFile = {
                name: this.videoFile.name,
            };
            const processCallback = sample => {
                return new Promise((resolve, reject) => {
                    this.mediabunnySampleResolver = resolve;
                    this.loadImage(
                        sample.toCanvasImageSource(),
                        videoFile,
                        this.videoDimensions
                    );
                });
            };

            const [output, conversion] = this.mediabunny.initConversion(
                this.videoFile,
                codec,
                outputFps,
                videoQuality,
                processCallback
            );
            conversion
                .then(conversion => {
                    if (!conversion.isValid) {
                        const reasons =
                            conversion.discardedTracks
                                ?.map(t => t.reason)
                                .join(', ') || 'Unknown';
                        const message = `Video conversion failed: ${reasons}`;
                        this.$refs.alertsContainer.displayOpenMessage(message);
                        throw new Error(message);
                    }

                    conversion.onProgress = p => {
                        this.videoConvertPercentage = Math.round(p * 100);
                    };
                    return conversion.execute();
                })
                .then(() => {
                    downloadVideo(output.target.buffer, outputFilename);
                    this.batchConvertState = BATCH_CONVERT_STATE.NONE;
                    this.mediabunnySampleResolver = null;
                    this.videoConvertPercentage = 0;
                });
        },
        loadBatchImages(
            batchImageMode,
            outputFilename,
            outputFps,
            codec,
            videoQuality
        ) {
            const files = this.$refs.openTab.getImageFiles();
            this.batchConvertState = BATCH_CONVERT_STATE.PROCESSING_FRAMES;
            this.batchImageMode = batchImageMode;
            this.batchImageQueue = files;
            this.batchImageCount = files.length;
            if (batchImageMode === BATCH_IMAGE_MODE_EXPORT_VIDEO) {
                this.videoFrameDuration = 1 / outputFps;
                const finalizeCallback = () => {
                    downloadVideo(
                        this.mediabunnyVideoOutput.target.buffer,
                        outputFilename
                    );
                };
                this.mediabunnyVideoOutput =
                    this.mediabunny.createOutput(finalizeCallback);
                this.mediabunnyVideoSource = this.mediabunny.createCanvasSource(
                    videoFrameOutputCanvas.canvas,
                    codec,
                    outputFps,
                    videoQuality
                );
                this.mediabunnyVideoOutput.addVideoTrack(
                    this.mediabunnyVideoSource,
                    {
                        frameRate: outputFps,
                    }
                );

                this.mediabunnyVideoOutput.start().then(() => {
                    this.loadNextBatchImage();
                });
            } else {
                this.loadNextBatchImage();
            }
        },
        batchProcessingCompleted() {
            if (this.batchImageMode === BATCH_IMAGE_MODE_EXPORT_VIDEO) {
                this.batchConvertState =
                    BATCH_CONVERT_STATE.MEDIABUNNY_FINALIZING_VIDEO;
                // add 2 final black frames, otherwise last image is not shown
                // need to add 1 frame so final image is shown
                // need to add second frame after that or final image is not shown for full duration
                fillCanvas(videoFrameOutputCanvas);
                this.mediabunnyVideoSource
                    .add(
                        this.batchImageCount * this.videoFrameDuration,
                        this.videoFrameDuration
                    )
                    .then(() =>
                        this.mediabunnyVideoSource.add(
                            (this.batchImageCount + 1) *
                                this.videoFrameDuration,
                            1
                        )
                    )
                    .then(() => {
                        this.mediabunnyVideoSource.close();
                        return this.mediabunnyVideoOutput.finalize();
                    })
                    .then(() => {
                        this.batchConvertState = BATCH_CONVERT_STATE.NONE;
                        this.mediabunnyVideoSource = null;
                        this.mediabunnyVideoOutput = null;
                    });
            } else {
                this.batchConvertState = BATCH_CONVERT_STATE.NONE;
            }
        },
        loadNextBatchImage() {
            if (this.batchImageQueue.length === 0) {
                this.batchProcessingCompleted();
                return;
            }

            const batchImageItem = this.batchImageQueue[0];
            const batchImageItemPromise =
                typeof batchImageItem === 'function'
                    ? batchImageItem()
                    : Promise.resolve(batchImageItem);

            batchImageItemPromise
                .then(item => Fs.openImageFile(item))
                .then(([image, file]) => {
                    if (!image) {
                        return this.onOpenImageError(file);
                    }
                    this.loadImage(image, file, {
                        height: image.height,
                        width: image.width,
                    });
                });
        },
        imageProcessingCompleted() {
            if (this.batchConvertState === BATCH_CONVERT_STATE.NONE) {
                return;
            }
            if (this.batchImageMode === BATCH_IMAGE_MODE_VIDEO_TO_VIDEO) {
                this.onSaveRequested(videoFrameOutputCanvas, true);
                this.mediabunnySampleResolver(videoFrameOutputCanvas.canvas);
                return;
            }
            let actionPromise;
            if (this.batchImageMode === BATCH_IMAGE_MODE_EXPORT_VIDEO) {
                this.onSaveRequested(videoFrameOutputCanvas, true);
                const frameIndex =
                    this.batchImageCount - this.batchImageQueue.length;
                const timestamp = frameIndex * this.videoFrameDuration;
                actionPromise = this.mediabunnyVideoSource.add(
                    timestamp,
                    this.videoFrameDuration
                );
            } else {
                // export image if we are in batch processing mode
                actionPromise = this.$refs.exportTab
                    .saveImage()
                    .then(() => sleep(100));
            }

            actionPromise.then(() => {
                this.batchImageQueue = this.batchImageQueue.slice(1);
                this.loadNextBatchImage();
            });
        },
        getMediabunnyReady() {
            if (this.hasRequestedMediabunny) {
                return;
            }
            this.hasRequestedMediabunny = true;
            import('../mediabunny.js').then(mediabunny => {
                this.mediabunny = mediabunny;

                getSupportedVideoCodecs(mediabunny).then(codecs => {
                    this.videoCodecs = codecs;
                });
            });
        },
        /**
         *
         * @param {ImageBitmap | HTMLVideoElement} image
         * @param {Object} file
         * @param {import('../canvas.js').Dimensions} dimensions
         */
        loadImage(image, file, dimensions) {
            const loadedImage = {
                ...dimensions,
                fileName: file.name,
                unsplash: file.unsplash || null,
            };
            this.exportFileNameSource = file.name;

            //resize large images if necessary
            const largeImageDimensionThreshold = 1200;
            const largestImageDimension = Math.max(
                loadedImage.width,
                loadedImage.height
            );
            if (
                this.automaticallyResizeLargeImages &&
                largestImageDimension > largeImageDimensionThreshold
            ) {
                const resizePercentage =
                    largeImageDimensionThreshold / largestImageDimension;
                Canvas.initializeCanvasWithImage(
                    originalImageCanvas,
                    image,
                    dimensions,
                    resizePercentage
                );
                loadedImage.width = originalImageCanvas.canvas.width;
                loadedImage.height = originalImageCanvas.canvas.height;
            } else {
                Canvas.initializeCanvasWithImage(
                    originalImageCanvas,
                    image,
                    dimensions
                );
            }
            originalImageCanvas.context.drawImage(
                originalImageCanvas.canvas,
                0,
                0
            );
            //finish loading image
            this.loadedImage = loadedImage;
            const zoomBar = this.$refs.zoomBar;
            //can't use reactive property, since it will be updated after this method finishes, so have to set manually
            zoomBar.image = loadedImage;
            zoomBar.zoomFit();
            tabsThatHaveSeenImageSet.clear();
            tabsThatHaveSeenImageSet.add(this.activeDitherComponentId);
            this.imageFiltersBeforeDitherChanged(true);
            //this is so mobile users will actually be able to see that an image has loaded
            //have to use a nexttick since unsplashAttributionContainer won't be in proper place on initial page load
            if (!this.isBatchConverting && !this.areControlsPinned()) {
                nextTick().then(() => {
                    this.$refs.unsplashAttributionContainer.scrollIntoView({
                        behavior: 'smooth',
                        block: 'start',
                    });
                });
            }
        },
        onWebglContextLost() {
            // Cached shaders and textures belong to the lost context.
            // Use workers until reload without changing the user's preference.
            this.webglContextLost = true;
        },
        retryInterruptedDither() {
            this.onWebglContextLost();
            // The workers already have this image. Retry the interrupted dither
            // even for manual previews, without advancing the batch queue.
            const currentImageId = imageId;
            nextTick().then(() => {
                if (currentImageId === imageId) {
                    this.activeDitherSection.ditherImageWithSelectedAlgorithm();
                }
            });
        },
        applyWebglPreFilters() {
            //reset source texture
            transformCanvasWebGl.gl.deleteTexture(sourceWebglTexture);
            sourceWebglTexture = WebGl.createAndLoadTextureFromCanvas(
                transformCanvasWebGl.gl,
                sourceCanvas.canvas
            );
            if (!this.areCanvasFiltersSupported) {
                this.applyWebGlCanvasFilters();
            }
            let hasImageBeenTransformed = false;
            hasImageBeenTransformed =
                this.bilateralFilterValueBeforeChanged() ||
                hasImageBeenTransformed;
            hasImageBeenTransformed =
                this.unsharpMaskFilterValuesChanged() ||
                hasImageBeenTransformed;
            hasImageBeenTransformed =
                this.imageSmoothingBeforeChanged() || hasImageBeenTransformed;

            if (hasImageBeenTransformed) {
                sourceCanvas.context.drawImage(
                    transformCanvasWebGl.canvas,
                    0,
                    0
                );
            }
        },
        imageFiltersBeforeDitherChanged(isNewImage = false) {
            //apply filters
            this.imagePixelationChanged();
            if (this.isWebglEnabledSetting && this.isWebglSupported) {
                this.isWebglCanvasReady = Canvas.resizeWebgl(
                    transformCanvasWebGl,
                    this.imageHeader
                );
            }
            if (
                this.isWebglEnabled &&
                !Canvas.runWebgl(
                    transformCanvasWebGl.gl,
                    this.applyWebglPreFilters
                )
            ) {
                this.onWebglContextLost();
                this.imagePixelationChanged();
            }

            //load image into the webworkers
            imageId = WorkerUtil.generateImageId(imageId);
            const buffer = Canvas.createSharedImageBuffer(sourceCanvas);
            const ditherWorkerMessage = WorkerUtil.createLoadImageMessage(
                imageId,
                this.imageHeader.width,
                this.imageHeader.height,
                buffer
            );
            ditherWorkers.forEach(ditherWorker => {
                ditherWorker.postMessage(ditherWorkerMessage);
            });
            // Wait for the dither components to receive the new WebGL flag.
            nextTick().then(() => {
                if (ditherWorkerMessage.imageId === imageId) {
                    this.activeDitherSection.imageLoaded(
                        this.imageHeader,
                        isNewImage
                    );
                }
            });
        },
        applyWebGlCanvasFilters() {
            const filters = this.imageFiltersRaw;
            //don't do anything if filters are all invalid or at defaults
            if (Object.keys(filters).length < 1) {
                return;
            }
            const imageHeader = this.imageHeader;
            WebGlCanvasFilters.filter(
                transformCanvasWebGl.gl,
                sourceWebglTexture,
                imageHeader.width,
                imageHeader.height,
                filters.contrast,
                filters.saturation,
                filters.brightness,
                filters.hue
            );
            sourceCanvas.context.drawImage(transformCanvasWebGl.canvas, 0, 0);
            transformCanvasWebGl.gl.deleteTexture(sourceWebglTexture);
            sourceWebglTexture = WebGl.createAndLoadTextureFromCanvas(
                transformCanvasWebGl.gl,
                sourceCanvas.canvas
            );
        },
        imagePixelationChanged() {
            const scaleAmount = this.pixelateImageZoom / 100;
            const filters = this.areCanvasFiltersSupported
                ? this.imageFilters
                : '';
            Canvas.copy(
                originalImageCanvas,
                sourceCanvas,
                scaleAmount,
                filters
            );
            Canvas.copy(
                originalImageCanvas,
                transformCanvas,
                scaleAmount,
                filters
            );

            //we have to unset hue-rotate here, otherwise it will remain set for some reason even though other filters reset
            if (
                this.areCanvasFiltersSupported &&
                transformCanvas.context.filter
            ) {
                transformCanvas.context.filter = 'hue-rotate(0deg)';
                sourceCanvas.context.filter = 'hue-rotate(0deg)';
            }
        },
        bilateralFilterValueBeforeChanged() {
            const filterExponent =
                this.bilateralFilterValues[
                    this.selectedBilateralFilterValueBefore
                ];
            if (filterExponent < 0) {
                return false;
            }
            const imageHeader = this.imageHeader;
            sourceWebglTexture = WebGlBilateralFilter.filterImage(
                transformCanvasWebGl,
                sourceWebglTexture,
                imageHeader.width,
                imageHeader.height,
                filterExponent
            );
            return true;
        },
        unsharpMaskFilterValuesChanged() {
            if (
                !this.isUnsharpMaskStrengthEnabled ||
                !this.isUnsharpMaskRadiusEnabled
            ) {
                return false;
            }

            const imageHeader = this.imageHeader;
            sourceWebglTexture = webglUnsharpMask(
                transformCanvasWebGl.gl,
                sourceWebglTexture,
                imageHeader.width,
                imageHeader.height,
                this.unsharpMaskRadius,
                this.unsharpMaskStrength
            );

            transformCanvasWebGl.gl.deleteTexture(sourceWebglTexture);
            sourceWebglTexture = WebGl.createAndLoadTextureFromCanvas(
                transformCanvasWebGl.gl,
                transformCanvasWebGl.canvas
            );

            return true;
        },
        //image smoothing after pixelation, before dither
        imageSmoothingBeforeChanged() {
            const smoothingRadius =
                this.imageSmoothingValues[
                    this.selectedImageSmoothingRadiusBefore
                ];
            if (!this.isSmoothingEnabled || smoothingRadius <= 0) {
                return false;
            }
            const imageHeader = this.imageHeader;
            //smoothing
            WebGlSmoothing.smooth(
                transformCanvasWebGl.gl,
                sourceWebglTexture,
                imageHeader.width,
                imageHeader.height,
                smoothingRadius
            );
            transformCanvasWebGl.gl.deleteTexture(sourceWebglTexture);
            sourceWebglTexture = WebGl.createAndLoadTextureFromCanvas(
                transformCanvasWebGl.gl,
                transformCanvasWebGl.canvas
            );

            return true;
        },
        //image smoothing after dither
        imageSmoothingAfterChanged() {
            const smoothingRadius =
                this.imageSmoothingValues[
                    this.selectedImageSmoothingRadiusAfter
                ];
            if (!this.isSmoothingEnabled || smoothingRadius <= 0) {
                return false;
            }
            const imageHeader = this.imageHeader;
            //smoothing
            WebGlSmoothing.smooth(
                transformCanvasWebGl.gl,
                ditherOutputWebglTexture,
                imageHeader.width,
                imageHeader.height,
                smoothingRadius
            );
            return true;
        },
        bilateralFilterValueAfterChanged() {
            const filterExponent =
                this.bilateralFilterValues[
                    this.selectedBilateralFilterValueAfter
                ];
            if (filterExponent < 0) {
                return false;
            }
            const imageHeader = this.imageHeader;
            ditherOutputWebglTexture = WebGlBilateralFilter.filterImage(
                transformCanvasWebGl,
                ditherOutputWebglTexture,
                imageHeader.width,
                imageHeader.height,
                filterExponent
            );

            return true;
        },
        imageFiltersAfterDitherChanged() {
            if (!this.isWebglEnabled) {
                return false;
            }
            if (
                !Canvas.runWebgl(
                    transformCanvasWebGl.gl,
                    this.applyWebglPostFilters
                )
            ) {
                this.retryInterruptedDither();
                return false;
            }
            this.zoomImage();
            return true;
        },
        applyWebglPostFilters() {
            transformCanvasWebGl.gl.deleteTexture(ditherOutputWebglTexture);
            ditherOutputWebglTexture = WebGl.createAndLoadTextureFromCanvas(
                transformCanvasWebGl.gl,
                ditherOutputCanvas.canvas
            );
            let hasImageBeenTransformed = false;
            hasImageBeenTransformed =
                this.bilateralFilterValueAfterChanged() ||
                hasImageBeenTransformed;
            hasImageBeenTransformed =
                this.imageSmoothingAfterChanged() || hasImageBeenTransformed;
            if (hasImageBeenTransformed) {
                Canvas.copy(transformCanvasWebGl, transformCanvas);
            } else {
                //reset output when no filters active
                Canvas.copy(ditherOutputCanvas, transformCanvas);
            }
            //reset the outline, since it needs to be merged with transformCanvas
            this.$refs.outlineFilterControls.imageOutlineFilterAction();
        },
        onOutlineFilterDisplayRequested(callback) {
            callback(transformCanvas, transformCanvasWebGl);
        },
        onResourcesForOutlineFilterRequested(callback) {
            const imageWidth = this.imageHeader.width;
            const imageHeight = this.imageHeader.height;
            callback(
                imageWidth,
                imageHeight,
                sourceWebglTexture,
                ditherOutputWebglTexture,
                transformCanvasWebGl,
                this.$refs.colorDitherSection.selectedColorsVec
            );
        },
        areControlsPinned() {
            return (
                getComputedStyle(this.$refs.controlsContainer).getPropertyValue(
                    'position'
                ) === 'fixed'
            );
        },
        /**
         * Zoom stuff
         */
        zoomImage() {
            const scaleAmount =
                this.$refs.zoomBar.zoom / this.pixelateImageZoom;
            Canvas.copy(sourceCanvas, sourceCanvasOutput, scaleAmount);
            Canvas.copy(
                this.transformedSourceCanvas,
                transformCanvasOutput,
                scaleAmount
            );
        },
        onDimensionsRequestedForZoomFit(callback) {
            const areControlsPinned = this.areControlsPinned();
            const controlsContainerWidth = areControlsPinned
                ? this.$refs.controlsContainer.offsetWidth
                : 0;
            const canvasMargin = this.showOriginalImage
                ? parseInt(
                      getComputedStyle(
                          this.$refs.imageCanvasSupercontainer
                              .sourceCanvasOutput
                      )
                          .getPropertyValue('margin-right')
                          .replace(/[\D]/, '')
                  )
                : 0;

            callback(areControlsPinned, controlsContainerWidth, canvasMargin);
        },
        //webworker stuff
        workerMessageReceivedDispatcher(e) {
            const messageData = e.data;
            const messageImageId = messageData.imageId;
            //check for race condition where worker was working on old image
            if (messageImageId !== imageId) {
                return;
            }
            const messageTypeId = messageData.messageTypeId;
            switch (messageTypeId) {
                case WorkerHeaders.DITHER:
                case WorkerHeaders.DITHER_BW:
                case WorkerHeaders.HISTOGRAM:
                    this.$refs.bwDitherSection.ditherWorkerMessageReceivedDispatcher(
                        messageTypeId,
                        messageData
                    );
                    break;
                default:
                    this.$refs.colorDitherSection.ditherWorkerMessageReceivedDispatcher(
                        messageTypeId,
                        messageData
                    );
                    break;
            }
        },
        onRequestDisplayTransformedImage(componentId) {
            if (componentId === this.activeDitherComponentId) {
                if (this.isWebglEnabled) {
                    //copy output to ditherOutputCanvas so we don't lose it for post filter dithers
                    Canvas.copy(transformCanvas, ditherOutputCanvas);
                    if (!this.imageFiltersAfterDitherChanged()) {
                        return;
                    }
                } else {
                    this.zoomImage();
                }
                this.imageProcessingCompleted();
            }
        },
        onCanvasesRequested(componentId, callback) {
            if (componentId === this.activeDitherComponentId) {
                try {
                    callback(
                        transformCanvas,
                        transformCanvasWebGl,
                        sourceWebglTexture
                    );
                } catch (error) {
                    // Losing the context during shader setup can also throw.
                    if (
                        !this.isWebglEnabled ||
                        !transformCanvasWebGl.gl.isContextLost()
                    ) {
                        throw error;
                    }
                    this.retryInterruptedDither();
                }
            }
        },
        //used to build callback functions for onRequestDisplayTransformedImage and onCanvasesRequested
        //so that requester is not aware of, and thus cannot change their componentId
        requestPermissionCallbackBuilder(componentId, callback) {
            return (...args) => {
                callback(componentId, ...args);
            };
        },
        onWorkerRequested(callback) {
            let worker = ditherWorkers.getNextWorker();
            callback(worker);
        },
        showModalPrompt(...modalPromptArgs) {
            this.$refs.modalPromptComponent.show(...modalPromptArgs);
        },
        /**
         * Open tab
         */
        onOpenImageError(errorMessage) {
            this.$refs.alertsContainer.displayOpenMessage(errorMessage);
        },
        /**
         * Image tab
         */
        imageFilterSteppedDropdownOption(index, offValue = 0) {
            return index === offValue ? 'None' : index;
        },
    },
};
</script>
