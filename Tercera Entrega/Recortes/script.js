
/* =========================================================
   BATCH IMAGE CROPPER
   VERSION ESTABLE CORREGIDA
========================================================= */

// =========================
// REFERENCIAS DOM
// =========================
const imageInput = document.getElementById("imageInput");
const cropperImage = document.getElementById("cropperImage");

const xInput = document.getElementById("xInput");
const yInput = document.getElementById("yInput");
const widthInput = document.getElementById("widthInput");
const heightInput = document.getElementById("heightInput");

const applyCropBtn = document.getElementById("applyCropBtn");
const downloadZipBtn = document.getElementById("downloadZipBtn");

const previewGrid = document.getElementById("previewGrid");

const totalImagesEl = document.getElementById("totalImages");
const processedImagesEl = document.getElementById("processedImages");

const tabButtons = document.querySelectorAll(".tab-btn");
const tabContents = document.querySelectorAll(".tab-content");

// =========================
// VARIABLES GLOBALES
// =========================
let cropper = null;
let loadedFiles = [];
let processedImages = [];

let isUpdatingInputs = false;
let isUpdatingCropper = false;

// =========================
// TABS
// =========================
tabButtons.forEach(button => {

    button.addEventListener("click", () => {

        tabButtons.forEach(btn =>
            btn.classList.remove("active")
        );

        tabContents.forEach(tab =>
            tab.classList.remove("active")
        );

        button.classList.add("active");

        const target =
            document.getElementById(
                button.dataset.tab
            );

        target.classList.add("active");
    });
});

// =========================
// CARGA DE IMÁGENES
// =========================
imageInput.addEventListener(
    "change",
    handleImageUpload
);

function handleImageUpload(event) {

    loadedFiles =
        Array.from(event.target.files);

    processedImages = [];

    previewGrid.innerHTML = "";

    totalImagesEl.textContent =
        loadedFiles.length;

    processedImagesEl.textContent = "0";

    if (!loadedFiles.length) return;

    initializeCropperWithFirstImage();
}

// =========================
// INICIALIZAR CROPPER
// =========================
function initializeCropperWithFirstImage() {

    const firstFile = loadedFiles[0];

    const objectURL =
        URL.createObjectURL(firstFile);

    cropperImage.src = objectURL;

    cropperImage.onload = () => {

        if (cropper) {
            cropper.destroy();
        }

        cropper = new Cropper(cropperImage, {

            viewMode: 0,
            responsive: true,
            background: false,

            movable: true,
            scalable: false,
            zoomable: true,
            rotatable: false,

            cropBoxResizable: true,
            cropBoxMovable: true,

            autoCropArea: 0.5,

            minCropBoxWidth: 50,
            minCropBoxHeight: 50,

            crop() {

                if (
                    isUpdatingCropper
                ) return;

                isUpdatingInputs = true;

                const data =
                    cropper.getData(true);

                xInput.value =
                    Math.round(data.x);

                yInput.value =
                    Math.round(data.y);

                widthInput.value =
                    Math.round(data.width);

                heightInput.value =
                    Math.round(data.height);

                isUpdatingInputs = false;
            }
        });

        // liberar memoria
        setTimeout(() => {

            URL.revokeObjectURL(
                objectURL
            );

        }, 1000);
    };
}

// =========================
// INPUTS -> CROPPER
// =========================
[
    xInput,
    yInput,
    widthInput,
    heightInput

].forEach(input => {

    input.addEventListener(
        "input",
        updateCropperFromInputs
    );
});

function updateCropperFromInputs() {

    if (
        !cropper ||
        isUpdatingInputs
    ) return;

    isUpdatingCropper = true;

    const imageWidth =
        cropperImage.naturalWidth;

    const imageHeight =
        cropperImage.naturalHeight;

    let x =
        parseInt(xInput.value) || 0;

    let y =
        parseInt(yInput.value) || 0;

    let width =
        parseInt(widthInput.value) || 100;

    let height =
        parseInt(heightInput.value) || 100;

    // evitar negativos
    x = Math.max(0, x);
    y = Math.max(0, y);

    width = Math.max(10, width);
    height = Math.max(10, height);

    // limitar horizontal
    if (x + width > imageWidth) {

        width = imageWidth - x;
    }

    // limitar vertical
    if (y + height > imageHeight) {

        height = imageHeight - y;
    }

    cropper.setData({
        x,
        y,
        width,
        height
    });

    isUpdatingCropper = false;
}

// =========================
// APLICAR RECORTE
// =========================
applyCropBtn.addEventListener(
    "click",
    processBatchCrop
);

async function processBatchCrop() {

    if (
        !loadedFiles.length ||
        !cropper
    ) {

        alert(
            "Primero debes cargar imágenes."
        );

        return;
    }

    processedImages = [];

    previewGrid.innerHTML = "";

    // =========================
    // DATOS REALES
    // =========================
    const cropData =
        cropper.getData(true);

    const realWidth =
        cropperImage.naturalWidth;

    const realHeight =
        cropperImage.naturalHeight;

    // =========================
    // NORMALIZAR
    // =========================
    let sx =
        Math.round(cropData.x);

    let sy =
        Math.round(cropData.y);

    let sw =
        Math.round(cropData.width);

    let sh =
        Math.round(cropData.height);

    sx = Math.max(0, sx);
    sy = Math.max(0, sy);

    sw = Math.max(10, sw);
    sh = Math.max(10, sh);

    // =========================
    // EVITAR OVERFLOW
    // =========================
    if (sx + sw > realWidth) {

        sw = realWidth - sx;
    }

    if (sy + sh > realHeight) {

        sh = realHeight - sy;
    }

    // =========================
    // VALIDACIÓN FINAL
    // =========================
    if (

        sw <= 0 ||
        sh <= 0 ||

        sx >= realWidth ||
        sy >= realHeight

    ) {

        console.error({

            sx,
            sy,
            sw,
            sh,

            realWidth,
            realHeight

        });

        alert(
            "Las coordenadas del recorte son inválidas."
        );

        return;
    }

    console.log("RECORTE FINAL:", {

        sx,
        sy,
        sw,
        sh

    });

    // =========================
    // PROCESAR LOTE
    // =========================
    for (
        let index = 0;
        index < loadedFiles.length;
        index++
    ) {

        const file =
            loadedFiles[index];

        try {

            const processed =
                await cropSingleImage(
                    file,
                    {
                        sx,
                        sy,
                        sw,
                        sh
                    }
                );

            processedImages.push(
                processed
            );

            renderPreviewCard(
                processed,
                index
            );

            processedImagesEl.textContent =
                processedImages.length;

        } catch (error) {

            console.error(
                `Error procesando ${file.name}`,
                error
            );
        }
    }

    activatePreviewTab();
}

// =========================
// RECORTE INDIVIDUAL
// =========================
async function cropSingleImage(
    file,
    cropData
) {

    try {

        // =========================
        // IMAGE BITMAP
        // =========================
        const imageBitmap =
            await createImageBitmap(file);

        // =========================
        // CANVAS
        // =========================
        const canvas =
            document.createElement("canvas");

        canvas.width =
            cropData.sw;

        canvas.height =
            cropData.sh;

        const ctx =
            canvas.getContext("2d");

        if (!ctx) {

            throw new Error(
                "No fue posible obtener contexto 2D."
            );
        }

        // =========================
        // DRAW IMAGE
        // =========================
        ctx.drawImage(

            imageBitmap,

            cropData.sx,
            cropData.sy,

            cropData.sw,
            cropData.sh,

            0,
            0,

            cropData.sw,
            cropData.sh
        );

        // =========================
        // GENERAR BLOB
        // =========================
        const blob =
            await new Promise(resolve => {

                canvas.toBlob(

                    resolve,

                    "image/jpeg",

                    0.95

                );
            });

        if (!blob) {

            throw new Error(
                "No fue posible generar blob."
            );
        }

        const croppedURL =
            URL.createObjectURL(blob);

        // =========================
        // LIMPIEZA MEMORIA
        // =========================
        imageBitmap.close();

        canvas.width = 0;
        canvas.height = 0;

        return {

            name:
                generateOutputName(
                    file.name
                ),

            blob,

            url: croppedURL
        };

    } catch (error) {

        console.error(
            "cropSingleImage ERROR:",
            error
        );

        throw error;
    }
}

// =========================
// GENERAR NOMBRE OUTPUT
// =========================
function generateOutputName(
    originalName
) {

    const extensionIndex =
        originalName.lastIndexOf(".");

    const baseName =
        extensionIndex > -1

            ? originalName.substring(
                0,
                extensionIndex
            )

            : originalName;

    return `${baseName}_cropped.jpg`;
}

// =========================
// PREVIEW CARD
// =========================
function renderPreviewCard(
    processedImage,
    index
) {

    const card =
        document.createElement("div");

    card.className =
        "preview-card";

    card.innerHTML = `

        <img
            src="${processedImage.url}"
            alt="preview-${index}"
        />

        <div class="preview-info">

            <div class="preview-name">
                ${processedImage.name}
            </div>

            <button class="download-single-btn">
                Descargar
            </button>

        </div>
    `;

    const downloadBtn =
        card.querySelector(
            ".download-single-btn"
        );

    downloadBtn.addEventListener(
        "click",
        () => {

            downloadSingleImage(
                processedImage
            );
        }
    );

    previewGrid.appendChild(card);
}

// =========================
// DESCARGA INDIVIDUAL
// =========================
function downloadSingleImage(
    imageData
) {

    const link =
        document.createElement("a");

    link.href = imageData.url;

    link.download =
        imageData.name;

    document.body.appendChild(link);

    link.click();

    document.body.removeChild(link);
}

// =========================
// DESCARGAR ZIP
// =========================
downloadZipBtn.addEventListener(
    "click",
    downloadZip
);

async function downloadZip() {

    if (!processedImages.length) {

        alert(
            "No hay imágenes procesadas."
        );

        return;
    }

    const zip = new JSZip();

    processedImages.forEach(image => {

        zip.file(
            image.name,
            image.blob
        );
    });

    const zipBlob =
        await zip.generateAsync({

            type: "blob",

            compression: "DEFLATE",

            compressionOptions: {
                level: 6
            }
        });

    const zipURL =
        URL.createObjectURL(zipBlob);

    const link =
        document.createElement("a");

    link.href = zipURL;

    link.download =
        "cropped_images.zip";

    document.body.appendChild(link);

    link.click();

    document.body.removeChild(link);

    setTimeout(() => {

        URL.revokeObjectURL(
            zipURL
        );

    }, 1000);
}

// =========================
// ACTIVAR TAB PREVIEW
// =========================
function activatePreviewTab() {

    tabButtons.forEach(btn =>
        btn.classList.remove("active")
    );

    tabContents.forEach(tab =>
        tab.classList.remove("active")
    );

    document
        .querySelector(
            '[data-tab="previewTab"]'
        )
        .classList.add("active");

    document
        .getElementById(
            "previewTab"
        )
        .classList.add("active");
}

// =========================
// LIMPIEZA MEMORIA
// =========================
window.addEventListener(
    "beforeunload",
    () => {

        processedImages.forEach(image => {

            if (image.url) {

                URL.revokeObjectURL(
                    image.url
                );
            }
        });

        if (cropper) {

            cropper.destroy();
        }
    }
);