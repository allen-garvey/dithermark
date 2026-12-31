<template>
    <div :class="$style.alertsContainer">
        <div
            class="alert danger"
            :class="$style.alert"
            v-if="showOpenImageErrorMessage && openImageErrorMessage"
            role="alert"
        >
            <div :class="$style.closeButtonContainer">
                <button
                    @click="showOpenImageErrorMessage = false"
                    :class="$style.closeButton"
                >
                    ×
                </button>
            </div>
            <template v-if="typeof openImageErrorMessage === 'object'">
                {{ openImageErrorMessage.beforeUrl }}
                <a
                    :href="openImageErrorMessage.url"
                    target="_blank"
                    rel="noopener noreferrer"
                    >{{ openImageErrorMessage.url }}</a
                >
                {{ openImageErrorMessage.afterUrl }}
            </template>
            <template v-else>
                {{ openImageErrorMessage }}
            </template>
        </div>
        <div
            class="alert warning"
            :class="$style.alert"
            v-if="showWebglWarningMessage && webglWarningMessage"
            role="alert"
        >
            <div :class="$style.closeButtonContainer">
                <button
                    @click="showWebglWarningMessage = false"
                    :class="$style.closeButton"
                >
                    ×
                </button>
            </div>
            {{ webglWarningMessage }}
        </div>
    </div>
</template>

<style lang="scss" module>
// alerts based on bootstrap alerts

.alertsContainer {
    max-width: 100vw;
    position: -webkit-sticky;
    position: sticky;
    //so displayed above unsplash attribution
    z-index: 1;
    left: 0;
    //so position sticky works
    display: inline-block;
    word-break: break-word;
}

@include mixins.pinned_controls_mq {
    .alertsContainer {
        top: 0;
        max-width: calc(100vw - #{variables.$pinned_dither_controls_width});
    }
}

.alert {
    display: inline-block;
    padding: 0.75em 1.25em;
}

.closeButtonContainer {
    display: flex;
    justify-content: flex-end;
}

.closeButton {
    background: transparent;
    border: none;
    color: inherit;
    font-size: 1.5rem;

    &:hover {
        cursor: pointer;
        font-weight: bold;
    }
}
</style>

<script>
export default {
    props: {
        isWebglEnabled: {
            type: Boolean,
            required: true,
        },
        webglContextLost: {
            type: Boolean,
            required: true,
        },
        isWebglCanvasReady: {
            type: Boolean,
            required: true,
        },
        loadedImage: {
            // type: Object, //object or null
            required: true,
        },
    },
    data() {
        return {
            showOpenImageErrorMessage: false,
            openImageErrorMessage: null,
            showWebglWarningMessage: false,
        };
    },
    computed: {
        webglWarningMessage() {
            if (!this.loadedImage || !this.isWebglEnabled) {
                return '';
            }
            if (this.webglContextLost) {
                return 'WebGL was interrupted. Dithermark will use web workers until you reload the page. Some filters are unavailable.';
            }
            if (!this.isWebglCanvasReady) {
                return 'This image is too large for WebGL. Dithermark will use web workers. Pixelate or resize the image to use WebGL filters.';
            }
            return '';
        },
    },
    watch: {
        webglWarningMessage() {
            this.showWebglWarningMessage = true;
        },
        loadedImage() {
            //everytime loadedImageChanges, reset webgl alert
            this.showWebglWarningMessage = true;
            //hide open image error message, since if image is opened,
            //there must not have been an error
            this.showOpenImageErrorMessage = false;
        },
    },
    methods: {
        displayOpenMessage(message) {
            this.openImageErrorMessage = message;
            this.showOpenImageErrorMessage = true;
        },
    },
};
</script>
