# DukaSmart user guide

For shop owners and shop assistants. DukaSmart helps you track stock, record sales and expenses, and see your profit, on your phone or computer.

## 1. Getting started
1. Open DukaSmart and tap **Start free**.
2. Enter your name, shop name, email and a password of at least 8 characters, then tap **Create account**.
3. Next time, use **Log in** with the same email and password. To leave, tap **Log out**.

![Landing page](screenshots/01-landing.png)

## 2. The dashboard
The first screen after logging in shows today at a glance: sales, expenses, profit and the number of products that need reordering. The chart compares your sales and expenses for the last seven days. Tap the DukaSmart logo at any time to come back here.

![Dashboard](screenshots/04-dashboard.png)

## 3. Adding your products
1. Add a supplier in **Suppliers** before creating products.
2. Open **Inventory** and tap **Add product**.
3. Type or scan a barcode and tap **Look up**. If Open Food Facts has the product, its name and category fill in; otherwise you can enter them yourself.
4. Enter the SKU, choose the supplier, selling price, cost price (what you paid), quantity and **Low stock alert at** level.
5. Tap **Save product**.

To change a product, tap **Edit** on its row. To remove it, tap **Delete**.

![Inventory](screenshots/05-inventory.png)

## 4. Recording a sale
1. Open **Sales**. Tap each product the customer is buying, or scan its barcode. Use + and − to change quantities. You cannot sell more than you have in stock.
2. Choose how the customer pays: **Cash**, **M-Pesa** or **Card**.
3. Tap the green button. For Cash and Card, stock goes down when the sale is saved. For M-Pesa, stock changes only after Daraja confirms payment.

### Paying with M-Pesa
1. With M-Pesa selected, tap **Request M-Pesa payment**.
2. Enter the customer's phone number and tap **Send payment prompt**.
3. The customer gets a prompt on their phone and enters their M-Pesa PIN. The screen waits up to 90 seconds.
4. When the payment goes through, the backend saves the sale. M-Pesa requires valid Daraja credentials and a publicly reachable HTTPS callback URL in `backend/.env`. If it fails, you see the reason and can try again.

![Sales](screenshots/07-sales.png)
![M-Pesa prompt](screenshots/08-mpesa-prompt.png)

## 5. Low-stock alerts and notifications
The bell at the top shows how many new notifications you have. Tap it to see:
- products that are **running low** or **out of stock**
- every new **sale** that was recorded

Tap **Mark as read** on one, or **Mark all as read**. Tap **Reorder** to go to Suppliers.

![Notifications](screenshots/14-notifications.png)

## 6. Reordering from suppliers
1. Open **Suppliers** and add the people you buy from, including a phone number for WhatsApp.
2. Under **Reorder low-stock items**, choose a supplier, untick anything you do not need and change the quantities.
3. Choose the supplier and tap **Send list on WhatsApp**. WhatsApp opens with the message already written. Just press send.

![Suppliers](screenshots/13-suppliers.png)

## 7. Expenses
Open **Expenses** and tap **+ Add expense** to record rent, transport, wages and other costs. You can **Edit** or **Delete** any entry. Your profit on the dashboard already takes these away.

![Expenses](screenshots/10-expenses.png)

## 8. Transactions and reports
- **Transactions** lists every sale. Filter by payment method, search by sale number, and tap a row to see what was sold.
- **Reports** shows revenue, gross profit, expenses and net profit for this week, month and year, with charts and your top-selling products.

![Reports](screenshots/12-reports.png)

## 9. Search
The search box at the top finds products, sales, suppliers and pages. Type a few letters, then tap a result to go there.

![Search](screenshots/16-search.png)

## 10. Your profile and settings
- **Profile:** add a photo, change your name, shop name, phone and location, or change your password.
- **Settings:** choose **Light** or **Dark** appearance, and log out.

![Dark mode](screenshots/19-settings-dark.png)

## 11. Using it on a phone
DukaSmart works on a phone browser. The menu becomes a row you can swipe sideways.

![Phone view](screenshots/21-mobile-sales.png)

## Tips and common questions
| Question | Answer |
|---|---|
| Why can't I add more of a product to the sale? | You have reached the stock you have. Add stock in Inventory first. |
| A product says "Low" | Your stock is at or below its **Reorder at** number. |
| The M-Pesa prompt did not arrive | Check the number, ask the customer to check their network, then tap **Try again**. |
| Camera scanning does not open | Allow camera access in the browser. It works only on a secure (https) page. |
| How is profit worked out? | Sales minus what the goods cost you, minus your expenses. |
