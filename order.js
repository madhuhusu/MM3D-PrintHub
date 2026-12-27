
const orderForm = document.getElementById("orderForm");

const quantityInput = document.getElementById("quantity");
const priceInput = document.getElementById("price");
const totalAmountInput = document.getElementById("totalAmount");

const result = document.getElementById("result");

// AUTOMATIC TOTAL CALCULATION
function updateTotal() {

    const quantity = Number(quantityInput.value);
    const price = Number(priceInput.value);

    if (quantity > 0 && price > 0) {
        totalAmountInput.value = quantity * price;
    } else {
        totalAmountInput.value = "";
    }
}

quantityInput.addEventListener("input", updateTotal);
priceInput.addEventListener("input", updateTotal);

updateTotal();

// PLACE ORDER
orderForm.addEventListener("submit", async function (event) {

    event.preventDefault();

    const orderData = {

        customer_name: document.getElementById("customerName").value.trim(),
        phone: document.getElementById("phone").value.trim(),
        email: document.getElementById("email").value.trim(),
        delivery_address: document.getElementById("address").value.trim(),
        product_name: document.getElementById("productName").value.trim(),
        quantity: Number(quantityInput.value),
        total_amount: Number(totalAmountInput.value)

    };

    result.textContent = "Placing your order...";

    try {

        const response = await fetch(
            "http://localhost:5000/api/orders",
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(orderData)
            }
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.message || "Order failed.");
        }

        const orderId = data.order?.id;

        if (orderId === undefined || orderId === null) {
            throw new Error("Order ID not received from server.");
        }

        // REDIRECT TO PAYMENT PAGE
        window.location.href =
            "payment.html?orderId=" +
            encodeURIComponent(orderId) +
            "&amount=" +
            encodeURIComponent(orderData.total_amount);

    }

    catch (error) {

        console.error("Order Error:", error);
        result.textContent = error.message;

    }

});
