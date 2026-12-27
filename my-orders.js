
const API_URL = "http://localhost:5000";

async function loadMyOrders() {
    const phone = document.getElementById("phone").value.trim();
    const message = document.getElementById("message");
    const container = document.getElementById("ordersContainer");

    message.textContent = "";
    message.style.color = "red";
    container.innerHTML = "";

    if (!/^\d{10}$/.test(phone)) {
        message.textContent = "Please enter a valid 10-digit phone number.";
        return;
    }

    try {
        const response = await fetch(
            `${API_URL}/api/my-orders/${encodeURIComponent(phone)}`
        );

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || "Unable to load orders.");
        }

        const orders = result.orders || [];

        if (orders.length === 0) {
            message.textContent = "No orders found for this phone number.";
            return;
        }

        message.style.color = "green";
        message.textContent = `${orders.length} order(s) found!`;

        orders.forEach(order => {
            const card = document.createElement("div");
            card.className = "order-card";

            const heading = document.createElement("h3");
            heading.textContent = `Order #${order.id}`;
            card.appendChild(heading);

            const details = [
                ["Product", order.product_name],
                ["Quantity", order.quantity],
                ["Total Amount", `₹${order.total_amount}`],
                ["Order Status", order.order_status || "Pending"],
                ["Payment Status", order.payment_status || "Pending"],
                ["Order Date", order.created_at
                    ? new Date(order.created_at).toLocaleString()
                    : "Not available"]
            ];

            details.forEach(([label, value]) => {
                const paragraph = document.createElement("p");
                const strong = document.createElement("strong");

                strong.textContent = `${label}: `;
                paragraph.appendChild(strong);
                paragraph.appendChild(
                    document.createTextNode(String(value ?? ""))
                );

                card.appendChild(paragraph);
            });

            // Cancel Order Button
            if (order.order_status === "Pending") {
                const cancelButton = document.createElement("button");
                cancelButton.textContent = "Cancel Order";
                cancelButton.style.backgroundColor = "#dc2626";
                cancelButton.style.color = "white";
                cancelButton.style.marginRight = "10px";

                cancelButton.addEventListener("click", async () => {
                    const confirmCancel = window.confirm(
                        `Are you sure you want to cancel Order #${order.id}?`
                    );

                    if (!confirmCancel) return;

                    cancelButton.disabled = true;
                    cancelButton.textContent = "Cancelling...";

                    try {
                        const cancelResponse = await fetch(
                            `${API_URL}/api/my-orders/${encodeURIComponent(order.id)}/cancel`,
                            {
                                method: "PUT",
                                headers: {
                                    "Content-Type": "application/json"
                                },
                                body: JSON.stringify({ phone })
                            }
                        );

                        const cancelResult = await cancelResponse.json();

                        if (!cancelResponse.ok) {
                            throw new Error(
                                cancelResult.message || "Unable to cancel order."
                            );
                        }

                        message.style.color = "green";
                        message.textContent = "Order cancelled successfully!";

                        await loadMyOrders();

                    } catch (error) {
                        cancelButton.disabled = false;
                        cancelButton.textContent = "Cancel Order";

                        message.style.color = "red";
                        message.textContent = error.message;
                    }
                });

                card.appendChild(cancelButton);
            }

            // Track Order Button
            const trackButton = document.createElement("button");
            trackButton.textContent = "Track Order";

            trackButton.addEventListener("click", () => {
                window.location.href =
                    `track-order.html?orderId=${encodeURIComponent(order.id)}`;
            });

            card.appendChild(trackButton);
            container.appendChild(card);
        });

    } catch (error) {
        message.style.color = "red";
        message.textContent =
            error.message || "Unable to load order history.";
    }
}
