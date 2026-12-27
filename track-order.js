
const API_URL = "http://localhost:5000";

async function trackOrder() {

    const orderId = document.getElementById("orderId").value;

    const message = document.getElementById("message");
    const orderDetails = document.getElementById("orderDetails");

    message.textContent = "";
    orderDetails.hidden = true;

    if (!orderId || Number(orderId) < 1) {
        message.textContent = "Please enter a valid Order ID.";
        return;
    }

    try {

        const response = await fetch(
            `${API_URL}/api/orders/${encodeURIComponent(orderId)}`
        );

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || "Order not found.");
        }

        const order = result.order;

        document.getElementById("displayId").textContent = order.id;

        document.getElementById("productName").textContent =
            order.product_name;

        document.getElementById("quantity").textContent =
            order.quantity;

        document.getElementById("amount").textContent =
            order.total_amount;

        document.getElementById("status").textContent =
            order.order_status || "Pending";

        document.getElementById("paymentStatus").textContent =
            order.payment_status || "Pending";

        orderDetails.hidden = false;

    } catch (error) {

        message.textContent = error.message ||
            "Unable to track order. Please try again.";

    }
}
