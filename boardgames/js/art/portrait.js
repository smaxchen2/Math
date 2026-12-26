// Every character is one picture, 800 x 920, drawn on a 400 x 460 sheet so that a part of it can be shown, such as the face.
// A lower box shows the upper part of the picture. The colour behind it is what shows until the picture has loaded.
export const portrait = (p, box) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box === 'face' ? p.face : '0 0 400 460'}" preserveAspectRatio="xMidYMin slice" role="img" aria-label="${p.name}"><rect width="400" height="460" fill="${p.bg}"/><image href="${p.img}" width="400" height="460"/></svg>`;
// The opening picture of a theme. app.css shows its whole width, cut at the top and the bottom where the window is low.
export const opening = (img, bg) => `<svg class="scene" viewBox="0 0 1200 620" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="1200" height="620" fill="${bg}"/><image href="${img}" width="1200" height="620" preserveAspectRatio="xMidYMid slice"/></svg>`;
