import {
    UNSPLASH_DOWNLOAD_URL,
    UNSPLASH_API_PHOTO_ID_QUERY_KEY,
} from '../../constants.js';

// so that only send API call the first time the photo is downloaded
const idsRegistered = new Set();

export const registerUnsplashDownload = unsplashId => {
    if (!idsRegistered.has(unsplashId)) {
        idsRegistered.add(unsplashId);
        fetch(
            `${UNSPLASH_DOWNLOAD_URL}?${UNSPLASH_API_PHOTO_ID_QUERY_KEY}=${unsplashId}`
        );
    }
};
