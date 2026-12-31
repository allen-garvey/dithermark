# Dithermark

An interactive, in-browser playground for image dithering and color quantization algorithms. Demo at [app.dithermark.com](https://app.dithermark.com).

## Running offline

Standalone desktop builds can be found [on the releases page.](https://github.com/allen-garvey/dithermark/releases).

## Documentation

* FAQ for *using* this project can be found at [dithermark.com/faq](https://dithermark.com/faq)
* Documentation for building and local development can be found in `docs/building.md`
* Guides for other common tasks, such as: creating a release build, setting up random images with Unsplash, and increasing the color count for color dithers can be found in the `docs` folder

## Known Limitations

* WebGL dithering requires the image to fit in a single texture and drawing buffer. Larger images use web workers instead. Pixelating or resizing the image can make WebGL filters available again. If the browser loses the WebGL context, Dithermark uses web workers until you reload the page.

## License

Dithermark is released under the MIT License. See license.txt for more details.