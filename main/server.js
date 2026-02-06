const fs = require("fs");
const https = require("https");
const express = require("express");
const path = require("path");
const bodyParser = require('body-parser');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');

const app = express();
app.use(express.static(path.join(__dirname, "build")));
app.use(bodyParser.json());

// In-memory user store (for demonstration purposes)
const users = [];
const orders = [];
const SECRET_KEY = 'your_secret_key'; // Replace with a strong secret key in a real app

// Middleware to verify JWT
const verifyToken = (req, res, next) => {
    const token = req.headers['authorization'];
    if (!token) {
        return res.status(403).json({ message: 'No token provided' });
    }
    jwt.verify(token.split(' ')[1], SECRET_KEY, (err, decoded) => {
        if (err) {
            return res.status(500).json({ message: 'Failed to authenticate token' });
        }
        req.userId = decoded.id;
        next();
    });
};

// Registration endpoint
app.post('/api/register', async (req, res) => {
    try {
        const { name, email, password } = req.body;

        // Check if user already exists
        if (users.find(user => user.email === email)) {
            return res.status(400).json({ message: 'User already exists' });
        }

        // Hash the password
        const hashedPassword = await bcrypt.hash(password, 10);

        // Create a new user
        const newUser = { id: users.length + 1, name, email, password: hashedPassword };
        users.push(newUser);

        res.status(201).json({ message: 'User registered successfully' });
    } catch (error) {
        res.status(500).json({ message: 'Server error' });
    }
});

// Login endpoint
app.post('/api/login', async (req, res) => {
    try {
        const { email, password } = req.body;

        // Find the user
        const user = users.find(user => user.email === email);
        if (!user) {
            return res.status(400).json({ message: 'Invalid credentials' });
        }

        // Check the password
        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(400).json({ message: 'Invalid credentials' });
        }

        // Create and sign a JWT
        const token = jwt.sign({ id: user.id, email: user.email, name: user.name }, SECRET_KEY, { expiresIn: '1h' });

        res.json({ token });
    } catch (error) {
        res.status(500).json({ message: 'Server error' });
    }
});

// Create order endpoint
app.post('/api/orders', verifyToken, (req, res) => {
    try {
        const { items } = req.body;
        const newOrder = {
            orderId: orders.length + 1,
            userId: req.userId,
            date: new Date(),
            items: items,
            status: 'Pending'
        };
        orders.push(newOrder);
        res.status(201).json({ message: 'Order created successfully', order: newOrder });
    } catch (error) {
        res.status(500).json({ message: 'Server error' });
    }
});

const productItems = [
    {
      id: 1,
      name: "Sheen Chair",
      modelSrc: "sheenchair.glb",
      iOSSrc: "sheenchair.usdz",
      category: "Furniture",
      color: "Orange",
      price: 1000,
      description: "A stylish and comfortable chair.",
      annotations: [
        {
          title: "comfortable-back",
          slot: "hotspot-1",
          position: "0.011597651675006926m 0.5744572599492905m -0.1383899854988515m",
          normal: "0.028332494851243895m 0.2137467602998606m 0.9764781575625839m",
          orbit: "10.89188deg 119.9775deg 0.03543022m",
          target: "-0.1053838m 0.01610652m 0.1076345m"
        }, {
          title: "comfortable-seat",
          slot: "hotspot-2",
          position: "0.008754174027053235m 0.3513235856998005m 0.1658749505478343m",
          normal: "-0.30988561688489596m 0.9507625837296717m -0.004627507703580716m",
          orbit: "10.89188deg 119.9775deg 0.03543022m",
          target: "-0.1053838m 0.01610652m 0.1076345m"
        },
      ]
    },
    {
      id: 2,
      name: "Office Chair",
      modelSrc: "OfficeChair.glb",
      iOSSrc: "OfficeChair.usdz",
      category: "Furniture",
      color: "black",
      price: 1500,
      description: "An ergonomic office chair.",
      annotations: [
        {
          title: "comfortable-back",
          slot: "hotspot-1",
          position: "0.011597651675006926m 0.5744572599492905m -0.1383899854988515m",
          normal: "0.028332494851243895m 0.2137467602998606m 0.9764781575625839m",
          orbit: "10.89188deg 119.9775deg 0.03543022m",
          target: "-0.1053838m 0.01610652m 0.1076345m"
        }, {
          title: "comfortable-seat",
          slot: "hotspot-2",
          position: "0.008754174027053235m 0.3513235856998005m 0.1658749505478343m",
          normal: "-0.30988561688489596m 0.9507625837296717m -0.004627507703580716m",
          orbit: "10.89188deg 119.9775deg 0.03543022m",
          target: "-0.1053838m 0.01610652m 0.1076345m"
        },
      ]
    },
    {
      id: 3,
      name: "pot",
      modelSrc: "pot.glb",
      iOSSrc: "pot.usdz",
      category: "Environment",
      color: "Red",
      price: 500,
      description: "A decorative pot.",
      annotations: [
        {
          title: "pot-structure",
          slot: "hotspot-1",
           position: "0.008754174027053235m 0.3513235856998005m 0.1658749505478343m",
          normal: "-0.30988561688489596m 0.9507625837296717m -0.004627507703580716m",
          orbit: "10.89188deg 119.9775deg 0.03543022m",
          target: "-0.1053838m 0.01610652m 0.1076345m"
        }
      ]
    },
    {
      id: 4,
      name: "Painting",
      modelSrc: "Painting.glb",
      iOSSrc: "Painting.usdz",
      category: "Art",
      color: "Brown",
      price: 2500,
      description: "A beautiful painting.",
      annotations: [
        {
          title: "wooden-frame",
          slot: "hotspot-1",
          position: "0.011597651675006926m 0.5744572599492905m -0.1383899854988515m",
          normal: "0.028332494851243895m 0.2137467602998606m 0.9764781575625839m",
          orbit: "10.89188deg 119.9775deg 0.03543022m",
          target: "-0.1053838m 0.01610652m 0.1076345m"
        }, {
          title: "pure-canvas",
          slot: "hotspot-2",
          position: "0.008754174027053235m 0.3513235856998005m 0.1658749505478343m",
          normal: "-0.30988561688489596m 0.9507625837296717m -0.004627507703580716m",
          orbit: "10.89188deg 119.9775deg 0.03543022m",
          target: "-0.1053838m 0.01610652m 0.1076345m"
        },
      ]
    },
    {
      id: 5,
      name: "Modern Chair",
      modelSrc: "chair.glb",
      iOSSrc: "chair.usdz",
      category: "Furniture",
      color: "Black",
      price: 1200,
      description: "A modern and sleek chair.",
      annotations: [
        {
          title: "comfortable-back",
          slot: "hotspot-1",
          position: "0.011597651675006926m 0.5744572599492905m -0.1383899854988515m",
          normal: "0.028332494851243895m 0.2137467602998606m 0.9764781575625839m",
          orbit: "10.89188deg 119.9775deg 0.03543022m",
          target: "-0.1053838m 0.01610652m 0.1076345m"
        },
        {
          title: "comfortable-seat",
          slot: "hotspot-2",
          position: "0.008754174027053235m 0.3513235856998005m 0.1658749505478343m",
          normal: "-0.30988561688489596m 0.9507625837296717m -0.004627507703580716m",
          orbit: "10.89188deg 119.9775deg 0.03543022m",
          target: "-0.1053838m 0.01610652m 0.1076345m"
        }
      ]
    },
    {
      id: 6,
      name: "Night Stand Lamp",
      modelSrc: "night_stand_lamp.glb",
      iOSSrc: "night_stand_lamp.usdz",
      category: "Lighting",
      color: "White",
      price: 800,
      description: "A lamp for your night stand.",
      annotations: [
        {
          title: "lamp-shade",
          slot: "hotspot-1",
          position: "0.011597651675006926m 0.5744572599492905m -0.1383899854988515m",
          normal: "0.028332494851243895m 0.2137467602998606m 0.9764781575625839m",
          orbit: "10.89188deg 119.9775deg 0.03543022m",
          target: "-0.1053838m 0.01610652m 0.1076345m"
        },
        {
          title: "base",
          slot: "hotspot-2",
          position: "0.008754174027053235m 0.3513235856998005m 0.1658749505478343m",
          normal: "-0.30988561688489596m 0.9507625837296717m -0.004627507703580716m",
          orbit: "10.89188deg 119.9775deg 0.03543022m",
          target: "-0.1053838m 0.01610652m 0.1076345m"
        }
      ]
    }
  ];

// Products endpoint
app.get('/api/products', (req, res) => {
    res.json(productItems);
});

// Single product endpoint
app.get('/api/products/:id', (req, res) => {
    const product = productItems.find(p => p.id === parseInt(req.params.id));
    if (product) {
        res.json(product);
    } else {
        res.status(404).json({ message: 'Product not found' });
    }
});

// Order history endpoint
app.get('/api/orders/history', verifyToken, (req, res) => {
    try {
        const userOrders = orders.filter(order => order.userId === req.userId);
        res.json(userOrders);
    } catch (error) {
        res.status(500).json({ message: 'Server error' });
    }
});

// The "catchall" handler: for any request that doesn't
// match one above, send back React's index.html file.
app.use((req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

const options = {
    key: fs.readFileSync("key.pem"),
    cert: fs.readFileSync("cert.pem")
};

https.createServer(options, app).listen(443, () => {
    console.log("Server running on https://your_ipv4_address:443");
});