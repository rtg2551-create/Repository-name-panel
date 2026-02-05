const express = require("express");
const fs = require("fs");

const app = express();
const PORT = 3000;
const ADMIN_PASSWORD = "2022555";
const DB_FILE = "keys.json";

app.use(express.urlencoded({ extended: true }));
app.use(express.json());

if (!fs.existsSync(DB_FILE)) {
    fs.writeFileSync(DB_FILE, JSON.stringify([]));
}

function loadKeys() {
    return JSON.parse(fs.readFileSync(DB_FILE));
}

function saveKeys(data) {
    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));
}

function generateKey() {
    const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
    let key = "";
    for (let i = 0; i < 16; i++) {
        key += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return key;
}

function daysFromNow(days) {
    const d = new Date();
    d.setDate(d.getDate() + days);
    return d;
}

function isExpired(expireDate) {
    if (!expireDate) return false;
    return new Date() > new Date(expireDate);
}

function layout(content) {
return `
<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8">
<title>Panel</title>
<style>
body{
margin:0;
font-family:Arial;
background:linear-gradient(135deg,#0f2027,#203a43,#2c5364);
display:flex;
justify-content:center;
align-items:center;
height:100vh;
color:white;
}
.box{
background:#111;
padding:30px;
border-radius:15px;
width:360px;
box-shadow:0 0 30px rgba(0,0,0,0.6);
text-align:center;
}
input,button{
width:100%;
padding:10px;
margin-top:10px;
border-radius:8px;
border:none;
}
button{
background:#00c6ff;
color:black;
font-weight:bold;
cursor:pointer;
}
.toggle{
display:flex;
justify-content:space-between;
margin:10px 0;
background:#222;
padding:10px;
border-radius:8px;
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
background:#ccc;
border-radius:20px;
top:0;left:0;right:0;bottom:0;
}
.slider:before{
position:absolute;
content:"";
height:16px;width:16px;
left:2px;bottom:2px;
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

/* ================= CUSTOMER ================= */

app.get("/", (req,res)=>{
res.send(layout(`
<h2>ENTER KEY</h2>
<form method="POST" action="/login">
<input name="key" placeholder="Enter key" required>
<button>ACCESS</button>
</form>
`));
});

app.post("/login",(req,res)=>{
let data = loadKeys();
let key = req.body.key;
let found = data.find(k=>k.key===key);

if(!found) return res.send(layout("Invalid Key"));
if(isExpired(found.expire)) return res.send(layout("Key Expired"));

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

<button onclick="injectGame()" style="margin-top:15px;background:#00ff99;">
🚀 ฉีดเข้าเกม
</button>

<p id="status" style="margin-top:10px;color:#00ff99;"></p>

<script>
function injectGame(){
document.getElementById("status").innerHTML = "กำลังฉีดเข้าเกม...";
setTimeout(function(){
document.getElementById("status").innerHTML = "✅ ฉีดเข้าเกมแล้ว";
},1500);
}
</script>
`));
});

/* ================= ADMIN ================= */

app.get("/admin",(req,res)=>{
res.send(layout(`
<h2>ADMIN LOGIN</h2>
<form method="POST" action="/admin">
<input type="password" name="password" placeholder="Password" required>
<button>LOGIN</button>
</form>
`));
});

app.post("/admin",(req,res)=>{
if(req.body.password!==ADMIN_PASSWORD)
return res.send(layout("Wrong Password"));

let keys = loadKeys();

let list = keys.map(k=>{
return `
<div style="background:#222;padding:10px;margin:8px;border-radius:10px;font-size:12px">
${k.key}<br>
Expire: ${k.expire ? k.expire : "Unlimited"}
<form method="POST" action="/renew">
<input type="hidden" name="key" value="${k.key}">
<input name="days" placeholder="Days to extend">
<button>Renew</button>
</form>
</div>
`;
}).join("");

res.send(layout(`
<h2>ADMIN PANEL</h2>

<form method="POST" action="/generate">
<button>Generate Unlimited Key</button>
</form>

<form method="POST" action="/generate-rent">
<input name="days" placeholder="Days">
<button>Generate Rent Key</button>
</form>

<h3>All Keys</h3>
<div style="max-height:200px;overflow:auto">${list}</div>
`));
});

app.post("/generate",(req,res)=>{
let data = loadKeys();
data.push({key:generateKey()});
saveKeys(data);
res.redirect("/admin");
});

app.post("/generate-rent",(req,res)=>{
let days = parseInt(req.body.days);
if(!days) return res.redirect("/admin");
let data = loadKeys();
data.push({key:generateKey(),expire:daysFromNow(days)});
saveKeys(data);
res.redirect("/admin");
});

app.post("/renew",(req,res)=>{
let data = loadKeys();
let found = data.find(k=>k.key===req.body.key);
if(found){
found.expire = daysFromNow(parseInt(req.body.days));
saveKeys(data);
}
res.redirect("/admin");
});

app.listen(PORT,()=>{
console.log("Server running at http://127.0.0.1:"+PORT);
});
