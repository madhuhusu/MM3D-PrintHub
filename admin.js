
const API_URL = "http://localhost:5000";

let adminToken = null;

// Admin Login
document.getElementById("loginForm").addEventListener("submit", async function (event) {
    event.preventDefault();

    const username = document.getElementById("username").value;
    const password = document.getElementById("password").value;
    const loginMessage = document.getElementById("loginMessage");

    try {
        const response = await fetch(`${API_URL}/api/admin/login`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ username, password })
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message);
        }

        adminToken = result.token;

        document.getElementById("loginSection").hidden = true;
        document.getElementById("dashboardSection").hidden = false;

        document.getElementById("password").value = "";

        loadOrders();

    } catch (error) {
        loginMessage.textContent = error.message || "Login failed!";
    }
});


// Load Customer Orders
async function loadOrders() {

    const table = document.getElementById("orderTable");
    const message = document.getElementById("message");

    try {

        const response = await fetch(`${API_URL}/api/admin/orders`, {
            headers: {
                "Authorization": `Bearer ${adminToken}`
            }
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message);
        }

        const orders = result.orders || [];

        document.getElementById("totalOrders").textContent = orders.length;

        document.getElementById("pendingOrders").textContent =
            orders.filter(order => order.order_status === "Pending").length;

        table.innerHTML = "";

        if (orders.length === 0) {

            table.innerHTML = `
                <tr>
                    <td colspan="7">No orders found.</td>
                </tr>
            `;

            return;
        }

        orders.forEach(order => {

            const row = document.createElement("tr");

            const paymentStatus = order.payment_status || "Pending";

            row.innerHTML = `
                <td>${order.id}</td>

                <td>${order.product_name}</td>

                <td>${order.quantity}</td>

                <td>₹${order.total_amount}</td>

                <td>${order.order_status}</td>

                <td>
                    <strong>${paymentStatus}</strong>
                </td>

                <td>

                    <select id="status-${order.id}">

                        <option value="Pending">Pending</option>
                        <option value="Processing">Processing</option>
                        <option value="Shipped">Shipped</option>
                        <option value="Delivered">Delivered</option>

                    </select>

                    <button onclick="updateStatus(${order.id})">
                        Update
                    </button>

                </td>
            `;

            table.appendChild(row);

            document.getElementById(`status-${order.id}`).value =
                order.order_status;

        });

        message.textContent = "";

    } catch (error) {

        console.error(error);

        message.textContent =
            error.message || "Unable to load orders.";

    }
}


// Update Order Status
async function updateStatus(orderId) {

    const status = document.getElementById(`status-${orderId}`).value;

    const message = document.getElementById("message");

    try {

        const response = await fetch(
            `${API_URL}/api/admin/orders/${orderId}`,
            {
                method: "PUT",

                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${adminToken}`
                },

                body: JSON.stringify({
                    order_status: status
                })
            }
        );

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message);
        }

        message.textContent =
            "Order status updated successfully!";

        await loadOrders();

    } catch (error) {

        console.error(error);

        message.textContent =
            error.message || "Unable to update order.";

    }
}


// Admin Logout
document.getElementById("logoutButton").addEventListener("click", function () {

    adminToken = null;

    document.getElementById("dashboardSection").hidden = true;

    document.getElementById("loginSection").hidden = false;

    document.getElementById("loginForm").reset();

    document.getElementById("loginMessage").textContent = "";

});


// Initial State
document.getElementById("dashboardSection").hidden = true;
