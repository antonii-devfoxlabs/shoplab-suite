# The checkout flow, mapped

ShopLab build 1.0, mapped in DevTools in a private window. Signed up
as an invented customer, one Cable Organizer in the cart, delivery
left at Courier. Network filtered by `api/v1`.

## 1. The cart, `/cart`

Requests when the page opens:

| Request               | Status |
| --------------------- | ------ |
| `GET /api/v1/account` | 200    |
| `GET /api/v1/cart`    | 200    |

Controls:

| Role         | Name                        | Test id                 |
| ------------ | --------------------------- | ----------------------- |
| `link`       | Cable Organizer             | `cart-line-10-link`     |
| `spinbutton` | Quantity of Cable Organizer | `cart-line-10-quantity` |
| `button`     | Update                      | `cart-line-10-update`   |
| `button`     | Remove                      | `cart-line-10-remove`   |
| `textbox`    | Promo code                  | `cart-promo-input`      |
| `button`     | Apply                       | `cart-promo-apply`      |
| `link`       | Checkout                    | `cart-summary-checkout` |

## 2. The checkout, `/checkout`

Requests after Checkout is clicked:

| Request                             | Status |
| ----------------------------------- | ------ |
| `GET /api/v1/cart?delivery=courier` | 200    |

Controls:

| Role      | Name               | Test id                     |
| --------- | ------------------ | --------------------------- |
| `radio`   | Courier €4.99      | `checkout-delivery-courier` |
| `radio`   | Post €3.49         | `checkout-delivery-post`    |
| `radio`   | Pickup point €2.49 | `checkout-delivery-pickup`  |
| `textbox` | Full name          | `checkout-full-name`        |
| `textbox` | Phone              | `checkout-phone`            |
| `textbox` | Address            | `checkout-address-line`     |
| `textbox` | City               | `checkout-city`             |
| `textbox` | Postcode           | `checkout-postcode`         |
| `button`  | Place Order        | `checkout-form-submit`      |

## 3. The order, `/orders/<number>?placed=1`

Requests after Place Order is clicked once:

| Request                       | Status |
| ----------------------------- | ------ |
| `POST /api/v1/orders`         | 201    |
| `GET /api/v1/cart`            | 200    |
| `GET /api/v1/orders/<number>` | 200    |

Controls:

| Role     | Name            | Test id                |
| -------- | --------------- | ---------------------- |
| `button` | Cancel Order    | `order-actions-cancel` |
| `link`   | All your orders | `order-open-orders`    |

## Cookies

| Cookie            | Set when              | HttpOnly | Secure |
| ----------------- | --------------------- | -------- | ------ |
| `shoplab_session` | Sign-up or sign-in    | ✓        | ✓      |
| `shoplab_cart`    | The first Add to Cart | ✓        | ✓      |
