
require("dotenv").config();

const express = require("express");
const cors = require("cors");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const multer = require("multer");
const { randomUUID } = require("crypto");
const { createClient } = require("@supabase/supabase-js");

const app = express();

app.use(cors());
app.use(express.json());


// ===============================
// 1. ENVIRONMENT CONFIGURATION
// ===============================

if (!process.env.SUPABASE_URL || !process.env.SUPABASE_KEY) {
    throw new Error("Please configure SUPABASE_URL and SUPABASE_KEY in .env");
}

if (!process.env.ADMIN_PASSWORD_HASH || !process.env.JWT_SECRET) {
    throw new Error("Admin password hash or JWT secret is missing.");
}

const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_KEY
);


// ===============================
// 2. MULTER FILE UPLOAD CONFIG
// ===============================

const storage = multer.memoryStorage();

const upload = multer({
    storage: storage,
    limits: {
        fileSize: 25 * 1024 * 1024
    },
    fileFilter: (req, file, callback) => {

        const allowedTypes = [
            "image/webp",
            "image/jpeg",
            "image/png",
            "model/gltf-binary",
            "model/gltf+json",
            "application/octet-stream",
            "application/json"
        ];

        const allowedExtensions = [
            ".glb",
            ".gltf",
            ".webp",
            ".jpg",
            ".jpeg",
            ".png"
        ];

        const extension = require("path")
            .extname(file.originalname)
            .toLowerCase();

        if (
            allowedTypes.includes(file.mimetype) &&
            allowedExtensions.includes(extension)
        ) {
            callback(null, true);
        } else {
            callback(new Error("Invalid file type. Upload GLB, GLTF or image files."));
        }
    }
});


// ===============================
// 3. HOME ROUTE
// ===============================

app.get("/", (req, res) => {
    res.send("Welcome to MM3D PrintHub Backend!");
});


// ===============================
// 4. PRODUCTS API
// ===============================

app.get("/api/products", (req, res) => {

    const products = [
        {
            id: 1,
            name: "3D Printed Toys",
            price: 299
        },
        {
            id: 2,
            name: "Home Decor",
            price: 499
        },
        {
            id: 3,
            name: "3D Miniatures",
            price: 399
        }
    ];

    res.json({
        success: true,
        products: products
    });
});


// ===============================
// 5. ADMIN LOGIN
// ===============================

app.post("/api/admin/login", async (req, res) => {

    try {

        const { username, password } = req.body;

        if (!username || !password) {
            return res.status(400).json({
                success: false,
                message: "Username and password required"
            });
        }

        if (username !== process.env.ADMIN_USERNAME) {
            return res.status(401).json({
                success: false,
                message: "Invalid username or password"
            });
        }

        const isValid = await bcrypt.compare(
            password,
            process.env.ADMIN_PASSWORD_HASH
        );

        if (!isValid) {
            return res.status(401).json({
                success: false,
                message: "Invalid username or password"
            });
        }

        const token = jwt.sign(
            {
                username: username,
                role: "admin"
            },
            process.env.JWT_SECRET,
            {
                expiresIn: "2h"
            }
        );

        res.json({
            success: true,
            message: "Admin login successful",
            token: token
        });

    } catch (error) {

        console.error("Login error:", error);

        res.status(500).json({
            success: false,
            message: "Server error"
        });
    }
});


// ===============================
// 6. ADMIN AUTHENTICATION
// ===============================

function verifyAdmin(req, res, next) {

    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return res.status(401).json({
            success: false,
            message: "Access denied. Please login first."
        });
    }

    const token = authHeader.split(" ")[1];

    try {

        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET
        );

        if (decoded.role !== "admin") {
            return res.status(403).json({
                success: false,
                message: "Admin access required"
            });
        }

        req.admin = decoded;
        next();

    } catch (error) {

        return res.status(401).json({
            success: false,
            message: "Invalid or expired token"
        });
    }
}


// ===============================
// 7. CUSTOMER PLACE ORDER
// ===============================

app.post("/api/orders", async (req, res) => {

    try {

        const {
            customer_name,
            phone,
            email,
            delivery_address,
            product_name,
            quantity,
            total_amount
        } = req.body;

        if (
            !customer_name ||
            !phone ||
            !email ||
            !delivery_address ||
            !product_name ||
            !Number.isInteger(Number(quantity)) ||
            Number(quantity) < 1 ||
            !Number.isFinite(Number(total_amount)) ||
            Number(total_amount) <= 0
        ) {
            return res.status(400).json({
                success: false,
                message: "Please provide valid order details"
            });
        }

        const { data, error } = await supabase
            .from("orders")
            .insert([
                {
                    customer_name,
                    phone,
                    email,
                    delivery_address,
                    product_name,
                    quantity: Number(quantity),
                    total_amount: Number(total_amount),
                    order_status: "Pending"
                }
            ])
            .select();

        if (error) {
            throw error;
        }

        res.status(201).json({
            success: true,
            message: "Order placed successfully!",
            order: data[0]
        });

    } catch (error) {

        console.error("Order error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to place order"
        });
    }
});


// ===============================
// 8. CUSTOMER ORDER TRACKING
// ===============================

app.get("/api/orders/:id", async (req, res) => {

    try {

        const orderId = Number(req.params.id);

        if (!Number.isInteger(orderId) || orderId <= 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid order ID"
            });
        }

        const { data, error } = await supabase
            .from("orders")
            .select("id, product_name, quantity, total_amount, order_status")
            .eq("id", orderId)
            .maybeSingle();

        if (error) {
            throw error;
        }

        if (!data) {
            return res.status(404).json({
                success: false,
                message: "Order not found"
            });
        }

        res.json({
            success: true,
            order: data
        });

    } catch (error) {

        console.error("Tracking error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to track order"
        });
    }
});


// ===============================
// 9. ADMIN VIEW ALL ORDERS
// ===============================

app.get("/api/admin/orders", verifyAdmin, async (req, res) => {

    try {

        const { data, error } = await supabase
            .from("orders")
            .select("*")
            .order("id", { ascending: false });

        if (error) {
            throw error;
        }

        res.json({
            success: true,
            orders: data
        });

    } catch (error) {

        console.error("Admin orders error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to load orders"
        });
    }
});


// ===============================
// 10. ADMIN UPDATE ORDER STATUS
// ===============================

app.put("/api/admin/orders/:id", verifyAdmin, async (req, res) => {

    try {

        const orderId = Number(req.params.id);
        const { order_status } = req.body;

        const allowedStatuses = [
            "Pending",
            "Processing",
            "Shipped",
            "Delivered"
        ];

        if (
            !Number.isInteger(orderId) ||
            orderId <= 0 ||
            !allowedStatuses.includes(order_status)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid order ID or status"
            });
        }

        const { data, error } = await supabase
            .from("orders")
            .update({
                order_status: order_status
            })
            .eq("id", orderId)
            .select();

        if (error) {
            throw error;
        }

        if (!data || data.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Order not found"
            });
        }

        res.json({
            success: true,
            message: "Order status updated successfully!",
            order: data[0]
        });

    } catch (error) {

        console.error("Update status error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to update order status"
        });
    }
});


// ===============================
// 11. CUSTOMER FILE UPLOAD
// ===============================

app.post("/api/upload", upload.single("file"), async (req, res) => {

    try {

        console.log("UPLOAD ROUTE HIT");

        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: "Please select a file"
            });
        }

        const extension = require("path")
            .extname(req.file.originalname)
            .toLowerCase();

        const fileName = `${randomUUID()}${extension}`;

        const { data, error } = await supabase.storage
            .from("customer-uploads")
            .upload(fileName, req.file.buffer, {
                contentType: req.file.mimetype,
                upsert: false
            });

        if (error) {
            throw error;
        }

        console.log("File uploaded:", data.path);

        res.status(200).json({
            success: true,
            message: "File uploaded successfully!",
            filePath: data.path
        });

    } catch (error) {

        console.error("Upload error:", error);

        res.status(500).json({
            success: false,
            message: error.message || "File upload failed"
        });
    }
});


// ===============================
// 12. API NOT FOUND
// ===============================

app.use("/api", (req, res) => {

    res.status(404).json({
        success: false,
        message: "API route not found: " + req.method + " " + req.originalUrl
    });
});


// ===============================
// 13. GLOBAL ERROR HANDLER
// ===============================

app.use((error, req, res, next) => {

    console.error("Server error:", error);

    if (res.headersSent) {
        return next(error);
    }

    res.status(400).json({
        success: false,
        message: error.message || "Something went wrong"
    });
});


// ===============================
// 14. START SERVER
// ===============================

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log("MM3D PrintHub Backend running on port " + PORT);
});
