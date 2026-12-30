// © 2019 Daniel Granovetter

let canvas = document.getElementById("collage");
let ctx = canvas.getContext("2d");

let canvasImg = [];

let imgPlaced = false;
let reverseImg = false;
let topText = "";
let bottomText = "";

let app = {
	init: function() {
		this.resize();
	},
	resize: function() {
		adjustCanvas();
	}
};

function getCanvasDimensions(whichSize) {
	let width;

	if (whichSize === undefined) {
		let screenSize = window.matchMedia("(min-width: 768px)");
		width = screenSize.matches ? 480 : 288;
	} else {
		width = whichSize;
	}

	let height;

	switch (document.getElementById("canvas_size").value) {
		case "square":
			height = width;
			break;
		case "2x1":
			height = width * 0.50;
			break;
		case "3x2":
			height = width * 0.66;
			break;
		case "4x3":
			height = width * 0.75;
			break;
		case "16x9":
			height = Math.round(width * 0.5625);
			break;
		default:
			height = width;
	}

	let orientation = document.getElementsByName("orientation");

	if (orientation[1].checked) {
		[width, height] = [height, width];
	}

	return [Math.round(width), Math.round(height)];
}

function adjustCanvas(whichSize, callback) {
	let dimensions = getCanvasDimensions(whichSize);

	ctx.canvas.width = dimensions[0];
	ctx.canvas.height = dimensions[1];

	adjustImg(callback);
}

async function create(callback) {
	let imgFile = document.getElementById("img_file");

	canvas.style.display = "inline-block";
	page.doProblem("");

	if (!imgFile.files.length) {
		imgPlaced = false;
		canvasImg = [];
		page.doProblem("Please select a valid image.");
		return;
	}

	if (imgFile.files.length > 6) {
		page.doProblem("Please upload a maximum of 6 pictures");
		return;
	}

	try {
		let loadedImages = await Promise.all(
			Array.from(imgFile.files).map(loadImage)
		);

		canvasImg = loadedImages;
		imgPlaced = true;

		if (reverseImg) canvasImg.reverse();

		renderCollage();

		document.getElementById("meme_button").disabled = false;
		document.getElementById("download_img").disabled = false;

		if (callback !== undefined) callback();

	} catch (error) {
		canvasImg = [];
		imgPlaced = false;
		page.doProblem("Please select valid JPG or PNG images.");
	}
}

function loadImage(file) {
	return new Promise((resolve, reject) => {
		if (!["image/jpeg", "image/png"].includes(file.type)) {
			reject(new Error("Invalid image type"));
			return;
		}

		let image = new Image();
		let imageURL = URL.createObjectURL(file);

		image.onload = () => {
			URL.revokeObjectURL(imageURL);
			resolve(image);
		};

		image.onerror = () => {
			URL.revokeObjectURL(imageURL);
			reject(new Error("Image could not be loaded"));
		};

		image.src = imageURL;
	});
}

function renderCollage(targetCtx = ctx) {
	if (!imgPlaced || canvasImg.length === 0) return;

	let width = targetCtx.canvas.width;
	let height = targetCtx.canvas.height;

	let doBorder = document.getElementById("do_border").checked;
	let space = doBorder ? width * 0.02 : 0;

	let area = {
		x: space,
		y: space,
		width: width - space * 2,
		height: height - space * 2
	};

	targetCtx.clearRect(0, 0, width, height);

	let landscape = width >= height;
	let count = canvasImg.length;

	// Number of images in each row.

	let rowCounts;

	if (count === 1) {
		rowCounts = [1];
	} else if (count === 2) {
		rowCounts = landscape ? [2] : [1, 1];
	} else if (count === 3) {
		rowCounts = landscape ? [3] : [1, 1, 1];
	} else if (count === 4) {
		rowCounts = [2, 2];
	} else if (count === 5) {
		rowCounts = landscape ? [2, 3] : [2, 1, 2];
	} else {
		rowCounts = landscape ? [3, 3] : [2, 2, 2];
	}

	let rows = rowCounts.length;
	let cellHeight = area.height / rows;
	let imageIndex = 0;

	for (let i = 0; i < rows; i++) {
		let columns = rowCounts[i];
		let cellWidth = area.width / columns;

		for (let j = 0; j < columns; j++) {
			let slot = {
				x: area.x + j * cellWidth,
				y: area.y + i * cellHeight,
				width: cellWidth,
				height: cellHeight
			};

			if (doBorder) {
				slot.width -= space;
				slot.height -= space;
			}

			drawImg(canvasImg[imageIndex], slot, targetCtx);
			imageIndex++;
		}
	}

	insertText(targetCtx);
}

function drawImg(img, slot, targetCtx = ctx) {
	if (!img || !img.complete || !img.naturalWidth) return;

	// Center-crop the image to fit its allotted space.

	let sourceRatio = img.naturalWidth / img.naturalHeight;
	let targetRatio = slot.width / slot.height;

	let sourceX = 0;
	let sourceY = 0;
	let sourceWidth = img.naturalWidth;
	let sourceHeight = img.naturalHeight;

	if (sourceRatio > targetRatio) {
		sourceWidth = img.naturalHeight * targetRatio;
		sourceX = (img.naturalWidth - sourceWidth) / 2;
	} else {
		sourceHeight = img.naturalWidth / targetRatio;
		sourceY = (img.naturalHeight - sourceHeight) / 2;
	}

	targetCtx.drawImage(
		img,
		sourceX,
		sourceY,
		sourceWidth,
		sourceHeight,
		slot.x,
		slot.y,
		slot.width,
		slot.height
	);
}

function adjustImg(callback) {
	if (imgPlaced) {
		renderCollage();

		if (callback !== undefined) callback();
	}
}

function doReverse() {
	reverseImg = !reverseImg;

	if (imgPlaced) {
		canvasImg.reverse();
		renderCollage();
	}
}

async function doDownload() {
	let collageName = document.getElementById("collage_name").value;

	if (!checkFileName(collageName)) {
		page.doProblem("Invalid name. Please use only letters and numbers, no spaces or special characters.");
		return;
	}

	if (!imgPlaced || canvasImg.length === 0) {
		page.doProblem("Please draw an image first.");
		return;
	}

	let dimensions = getCanvasDimensions(960);

	let newCanvas = document.createElement("canvas");
	newCanvas.width = dimensions[0];
	newCanvas.height = dimensions[1];

	let newCtx = newCanvas.getContext("2d");

	if (!newCtx) {
		page.doProblem("Unable to create the downloadable image.");
		return;
	}

	// Draw the same collage at the larger download resolution.

	renderCollage(newCtx);

	// Export as an actual JPEG file.

	newCanvas.toBlob(blob => {
		if (!blob) {
			page.doProblem("Unable to create the downloadable image.");
			return;
		}

		let imgURL = URL.createObjectURL(blob);
		let imgDownload = document.createElement("a");

		imgDownload.href = imgURL;
		imgDownload.download = collageName + ".jpg";

		document.body.appendChild(imgDownload);
		imgDownload.click();
		imgDownload.remove();

		setTimeout(() => URL.revokeObjectURL(imgURL), 1000);

	}, "image/jpeg", 0.92);
}

function checkFileName(fname) {
	if (typeof fname !== "string" || fname === "") return false;

	return /^[a-zA-Z0-9_-]+$/.test(fname);
}

function doMeme() {
	let meme = document.getElementById("meme");
	meme.style.display = "block";
}

function addText() {
	let textBox = event.target;

	if (textBox.id === "top_text") {
		topText = textBox.value.toUpperCase();
	} else if (textBox.id === "bottom_text") {
		bottomText = textBox.value.toUpperCase();
	}

	// Redraw using the already-loaded images.
	// No need to upload or reload anything.

	if (imgPlaced) renderCollage();
}

function insertText(targetCtx = ctx) {
	let textMargin = 0.10;
	let canvasSize = document.getElementById("canvas_size");

	if (targetCtx.canvas.width > targetCtx.canvas.height) {
		if (canvasSize.value === "3x2" || canvasSize.value === "16x9") {
			textMargin += 0.05;
		}
	}

	let textPosition = {
		top: textMargin * targetCtx.canvas.height,
		bottom: targetCtx.canvas.height -
			(textMargin * targetCtx.canvas.height)
	};

	let textStyle = document.getElementById("text_style");
	let textSize = document.getElementById("text_size");
	let textColor = document.getElementById("text_color");

	switch (textColor.value) {
		case "white":
			textColor = "white";
			break;
		case "red":
			textColor = "#ff4d4d";
			break;
		case "green":
			textColor = "#00ff00";
			break;
		case "blue":
			textColor = "#4db8ff";
			break;
		case "orange":
			textColor = "#ffcc00";
			break;
		case "purple":
			textColor = "#cc99ff";
			break;
	}

	switch (textSize.value) {
		case "very_large":
			textSize = 14;
			break;
		case "large":
			textSize = 12;
			break;
		case "medium":
			textSize = 10;
			break;
		case "small":
			textSize = 8;
			break;
		case "very_small":
			textSize = 6;
			break;
	}

	let font = "Arial";
	let style = "outline";

	if (document.getElementById("text_style").value === "comic_text") {
		font = "Comic";
	} else if (document.getElementById("text_style").value === "plain_text") {
		style = "";
		textSize -= 3;
	}

	displayText(
		topText, "auto", textPosition.top,
		font, style, position("w", textSize, targetCtx),
		"center", textColor, targetCtx
	);

	displayText(
		bottomText, "auto", textPosition.bottom,
		font, style, position("w", textSize, targetCtx),
		"center", textColor, targetCtx
	);
}

function position(p, f = 100, targetCtx = ctx) {
	let whichPosition = null;

	if (p === "w") whichPosition = targetCtx.canvas.width;
	if (p === "h") whichPosition = targetCtx.canvas.height;

	return Math.round(whichPosition * f / 100);
}




function displayText(
	txtStr, txtX, txtY, txtFont, txtStyle,
	txtSize, txtAlign, txtColor, targetCtx = ctx
) {
	if (!targetCtx || !txtStr) return;

	if (txtStyle !== "outline") {
		targetCtx.font = txtStyle + " " + txtSize + "px " + txtFont;
	} else {
		targetCtx.font = "900 " + txtSize + "px " + txtFont;
		targetCtx.strokeStyle = "black";
		targetCtx.miterLimit = 1;
	}

	targetCtx.textAlign = txtAlign;
	targetCtx.textBaseline = "middle";
	targetCtx.lineWidth = Math.max(1, Math.round(0.10 * txtSize));
	targetCtx.fillStyle = txtColor;

	// Reserve 10% of the canvas width for margins.
	// Also account for the outline thickness.

	let maxWidth = Math.round(
		0.90 * targetCtx.canvas.width - targetCtx.lineWidth
	);

	let maxLines = 3;

	let selectedSize = document.getElementById("text_size").value;
	let canvasSize = document.getElementById("canvas_size").value;

	if (targetCtx.canvas.width >= targetCtx.canvas.height) {
		if (selectedSize === "large" || selectedSize === "very_large") {
			maxLines--;

			if (canvasSize !== "square" && canvasSize !== "4x3") {
				maxLines--;
			}
		}
	}

	// Split text into words and construct appropriately sized lines.

	let words = txtStr.trim().split(/\s+/);
	let lines = [];
	let currentLine = "";

	for (let word of words) {
		if (!word) continue;

		// Reject individual words that cannot fit.

		if (targetCtx.measureText(word).width > maxWidth) {
			page.doProblem("Text is too long!");
			return;
		}

		let testLine = currentLine
			? currentLine + " " + word
			: word;

		if (targetCtx.measureText(testLine).width > maxWidth) {
			if (currentLine) {
				lines.push(currentLine);
				currentLine = word;
			} else {
				page.doProblem("Text is too long!");
				return;
			}
		} else {
			currentLine = testLine;
		}
	}

	if (currentLine) {
		lines.push(currentLine);
	}

	// Enforce the maximum number of lines.

	if (lines.length > maxLines) {
		page.doProblem("Text is too long!");
		return;
	}

	if (txtX === "auto") {
		txtX = position("w", 50, targetCtx);
	}

	// Center the lines around the original text position.

	let startY = txtY - (lines.length - 1) * txtSize * 0.6;

	// Draw in normal reading order.
	// maxWidth also acts as a final safety limit when drawing.

	for (let i = 0; i < lines.length; i++) {
		let y = startY + i * txtSize * 1.2;

		if (txtStyle === "outline") {
			targetCtx.strokeText(
				lines[i], txtX, y, maxWidth
			);
		}

		targetCtx.fillText(
			lines[i], txtX, y, maxWidth
		);
	}

	targetCtx.miterLimit = 10;
}
