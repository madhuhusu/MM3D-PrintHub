
const modelFile = document.getElementById("modelFile");
const modelViewer = document.getElementById("modelViewer");
const fileName = document.getElementById("fileName");
const message = document.getElementById("message");
const previewMessage = document.getElementById("previewMessage");

let currentModelURL = null;

// FILE SELECTION AND PREVIEW
modelFile.addEventListener("change", function () {

    const file = modelFile.files[0];

    if (!file) {
        fileName.textContent = "No file selected.";
        return;
    }

    const extension = file.name.split(".").pop().toLowerCase();

    const allowedFiles = ["glb", "gltf", "webp", "jpg", "jpeg", "png"];

    if (!allowedFiles.includes(extension)) {
        message.textContent = "File type not supported.";
        modelFile.value = "";
        return;
    }

    if (currentModelURL) {
        URL.revokeObjectURL(currentModelURL);
    }

    currentModelURL = URL.createObjectURL(file);

    fileName.textContent = "Selected File: " + file.name;
    message.textContent = "File selected successfully!";

    // 3D MODEL PREVIEW
    if (extension === "glb" || extension === "gltf") {

        modelViewer.style.display = "block";
        modelViewer.src = currentModelURL;
        previewMessage.innerHTML = "";

    }

    // IMAGE PREVIEW
    else {

        modelViewer.removeAttribute("src");
        modelViewer.style.display = "none";

        previewMessage.innerHTML = "";

        const image = document.createElement("img");

        image.src = currentModelURL;
        image.alt = "Uploaded Image";
        image.style.width = "100%";
        image.style.maxWidth = "500px";
        image.style.maxHeight = "400px";
        image.style.objectFit = "contain";

        previewMessage.appendChild(image);
    }

});

// UPLOAD FILE TO SUPABASE
async function uploadFile() {

    const file = modelFile.files[0];

    if (!file) {
        message.textContent = "Please select a file first.";
        return;
    }

    const formData = new FormData();

    formData.append("file", file);

    message.textContent = "Uploading...";

    try {

        const response = await fetch(
            "http://localhost:5000/api/upload",
            {
                method: "POST",
                body: formData
            }
        );

        const responseText = await response.text();

        console.log("Response Status:", response.status);
        console.log("Server Response:", responseText);

        let result;

        try {
            result = JSON.parse(responseText);
        } catch (error) {
            throw new Error("Server returned HTML instead of JSON.");
        }

        if (!response.ok || !result.success) {
            throw new Error(result.message || "Upload failed.");
        }

        message.textContent = "File uploaded successfully!";

        console.log("Supabase File Path:", result.filePath);

    }

    catch (error) {

        console.error("Upload Error:", error);
        message.textContent = error.message;

    }

}

// AUTOMATIC PRICE CALCULATION
function calculatePrice() {

    const material = document.getElementById("material");
    const weight = document.getElementById("weight");
    const totalPrice = document.getElementById("totalPrice");

    const pricePerGram = Number(material.value);
    const modelWeight = Number(weight.value);

    if (!weight.value || modelWeight <= 0 || !Number.isFinite(modelWeight)) {

        totalPrice.textContent = "Enter valid weight!";
        return;

    }

    const price = pricePerGram * modelWeight;

    totalPrice.textContent = "₹" + price.toFixed(2);

}
