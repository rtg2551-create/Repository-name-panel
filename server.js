const express = require("express");
const fs = require("fs");
const app = express();

const PORT = process.env.PORT || 3000;

app.use(express.urlencoded({ extended: true }));

const FILE = "keys.json";
const ADMIN_PASSWORD = "2022555";

/* ================== UTIL FUNCTIONS ================== */

function loadKeys() {
  if (!fs.existsSync(FILE)) {
    fs.writeFileSync(FILE, JSON.stringify([]));
  }
  return JSON.parse(fs.readFileSync(FILE));
}

function saveKeys(data) {
  fs.writeFileSync(FILE, JSON.stringify(data, null, 2));
}

function generateKey() {
  return Math.random().toString(36).substring(2, 10).toUpperCase();
}

function daysFromNow(days) {
  let d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString();
}

function isExpired(expire) {
  if (!expire) return false;
  return new Date(expire) < new Date();
}

function layout(content) {
  return `
  <html>
  <head>
  <title>Panel</title>
  <style>
  body{
    background:#0f172a;
    font-family:Arial;
    color:white;
    display:flex;
    justify-content:center;
    align-items:center;
    height:100vh;
  }
  .box{
    background:#111827;
    padding:25px;
    border-radius:10px;
    width:340px;
    box-shadow:0 0 20px rgba(0,0,0,0.5);
  }
  input,button{
    width:100%;
    padding:8px;
    margin-top:10px;
    border:none;
    border-radius:5px;
  }
  button{
    background:#00c6ff;
    cursor:pointer;
    font-weight:bold;
  }
  .toggle{
    display:flex;
    justify-content:space-between;
    align-items:center;
    margin:10px 0;
  }
  .switch{
    position:relative;
    display:inline-block;
    width:40px;
    height:20px;
  }
  .switch input{display:none;}
  .slider{
    position:absolute;
    cursor:pointer;
    top:0; left:0; right:0; bottom:0;
    background:#555;
    border-radius:20px;
  }
  .slider:before{
    position:absolute;
    content:"";
    height:14px;
    width:14px;
    left:3px;
    bottom:3px;
    background:white;
    border-radius:50%;
    transition:.3s;
  }
  input:checked + .slider{
    background:#00ff99;
  }
  input:checked + .slider:before{
    transform:translateX(20px);
  }
  a{color:#00c6ff;text-decoration:none;}
  </style>
  </head>
  <body>
  <div class="box">
  ${content}
  </div>
  </body>
  </html>
  `;
}

/* ================== CUSTOMER ================== */

app.get("/", (req, res) => {
  res.send(layout(`
    <h2>ENTER KEY</h2>
    <form method="POST" action="/login">
      <input name="key" placeholder="Enter your key" required>
      <button>ACCESS</button>
    </form>
  `));
});

app.post("/login", (req, res) => {
  let data = loadKeys();
  let key = req.body.key;
  let found = data.find(k => k.key === key);

  if (!found) return res.send(layout("<h3>Invalid Key</h3>"));
  if (found.disabled) return res.send(layout("<h3>Key Disabled</h3>"));
  if (isExpired(found.expire)) return res.send(layout("<h3>Key Expired</h3>"));

  res.send(layout(`
    <h2>ACCESS GRANTED</h2>

    <div class="toggle">ดูดหัว 70%
      <label class="switch">
      <input type="checkbox">
      <span class="slider"></span>
      </label>
    </div>

    <div class="toggle">กันรายงาน (สำคัญ)
      <label class="switch">
      <input type="checkbox">
      <span class="slider"></span>
      </label>
    </div>

    <div class="toggle">กันดำ (สำคัญ)
      <label class="switch">
      <input type="checkbox">
      <span class="slider"></span>
      </label>
    </div>

    <div class="toggle">กันแบน (สำคัญ)
      <label class="switch">
      <input type="checkbox">
      <span class="slider"></span>
      </label>
    </div>

    <button onclick="injectGame()" style="background:#00ff99;margin-top:15px;">
    🚀 ฉีดเข้าเกม
    </button>

    <p id="status" style="margin-top:10px;color:#00ff99;"></p>

    <script>
    function injectGame(){
      document.getElementById("status").innerHTML="กำลังฉีดเข้าเกม...";
      setTimeout(function(){
        document.getElementById("status").innerHTML="✅ ฉีดเข้าเกมแล้ว";
      },1500);
    }
    </script>
  `));
});

/* ================== ADMIN LOGIN ================== */

app.get("/admin", (req, res) => {
  res.send(layout(`
    <h2>ADMIN LOGIN</h2>
    <form method="POST" action="/admin">
      <input type="password" name="password" placeholder="Password">
      <button>LOGIN</button>
    </form>
  `));
});

app.post("/admin", (req, res) => {
  if (req.body.password !== ADMIN_PASSWORD)
    return res.send(layout("<h3>Wrong Password</h3>"));

  let data = loadKeys();

  let total = data.length;
  let active = data.filter(k => !k.disabled && !isExpired(k.expire)).length;
  let expired = data.filter(k => isExpired(k.expire)).length;
  let disabled = data.filter(k => k.disabled).length;

  let list = data.map(k => `
    <div style="border:1px solid #333;padding:8px;margin:5px 0;">
    Key: ${k.key}<br>
    Expire: ${k.expire || "Unlimited"}<br>
    Disabled: ${k.disabled ? "Yes" : "No"}

    <form method="POST" action="/toggle" style="display:inline;">
    <input type="hidden" name="key" value="${k.key}">
    <button>${k.disabled ? "Enable" : "Disable"}</button>
    </form>

    <form method="POST" action="/delete" style="display:inline;">
    <input type="hidden" name="key" value="${k.key}">
    <button onclick="return confirm('Delete this key?')">Delete</button>
    </form>
    </div>
  `).join("");

  res.send(layout(`
    <h2>ADMIN DASHBOARD</h2>

    <p>Total: ${total}</p>
    <p>Active: ${active}</p>
    <p>Expired: ${expired}</p>
    <p>Disabled: ${disabled}</p>

    <hr>

    <form method="POST" action="/generate">
      <button>Generate Unlimited Key</button>
    </form>

    <br>

    <form method="POST" action="/generate-rent">
      <input name="days" placeholder="Days">
      <button>Generate Rent Key</button>
    </form>

    <h3>All Keys</h3>
    <div style="max-height:300px;overflow:auto;">
      ${list}
    </div>
  `));
});

/* ================== ADMIN ACTIONS ================== */

app.post("/generate", (req, res) => {
  let data = loadKeys();
  data.push({ key: generateKey(), disabled: false });
  saveKeys(data);
  res.redirect("/admin");
});

app.post("/generate-rent", (req, res) => {
  let days = parseInt(req.body.days);
  if (!days) return res.redirect("/admin");

  let data = loadKeys();
  data.push({
    key: generateKey(),
    expire: daysFromNow(days),
    disabled: false
  });
  saveKeys(data);
  res.redirect("/admin");
});

app.post("/toggle", (req, res) => {
  let data = loadKeys();
  let found = data.find(k => k.key === req.body.key);
  if (found) found.disabled = !found.disabled;
  saveKeys(data);
  res.redirect("/admin");
});

app.post("/delete", (req, res) => {
  let data = loadKeys().filter(k => k.key !== req.body.key);
  saveKeys(data);
  res.redirect("/admin");
});

/* ============== ROUTES ============== */

app.get("/", (req, res) => {
  res.send("RTG Panel Online ✅");
});

/* ============== START SERVER ============== */

app.listen(PORT, () => {
  console.log("Server running on port", PORT);
});
