import {
    UNSPLASH_DOWNLOAD_URL,
    UNSPLASH_API_PHOTO_ID_QUERY_KEY,
} from '../../constants.js';

const isLocalhost = window.location.hostname === 'localhost';
// so that only send API call the first time the photo is downloaded
const idsRegistered = new Set();

/**
 *
 * @param {*} unsplashId
 * @param {boolean} isDev
 */
export const registerUnsplashDownload = (unsplashId, isDev) => {
    if ((isDev || !isLocalhost) && !idsRegistered.has(unsplashId)) {
        idsRegistered.add(unsplashId);
        fetch(
            `${UNSPLASH_DOWNLOAD_URL}?${UNSPLASH_API_PHOTO_ID_QUERY_KEY}=${unsplashId}`
        );
    }
};
