const express = require("express");
const { userModel } = require("./models");
const { Keypair, Transaction, Connection } = require("@solana/web3.js");
const jwt = require("jsonwebtoken");
const bs58 = require("bs58");
const cors = require("cors");
require("dotenv").config();
const connection = new Connection(process.env.ALCHEMY_URL); 
const app = express();
app.use(express.json());
app.use(cors());
const JWT_SECRET = process.env.JWT_SECRET;
app.post("/api/v1/signup", async (req, res) => {
    const username = req.body.username;
    const password = req.body.password;
    // Validate the inputs using zod, check if the user already exists, hash the password
    const keypair = new Keypair();
    await userModel.create({
        username,
        password,
        publicKey: keypair.publicKey.toString(),
        privateKey: keypair.secretKey.toString()
    });
    res.json({
        message: keypair.publicKey.toString()
    });
});
app.post("/api/v1/signin", async (req, res) => {
    const username = req.body.username;
    const password = req.body.password;
    const user = await userModel.findOne({
        username: username,
        password: password
    });
    if(user) {
        const token = jwt.sign({
            id: user
        }, JWT_SECRET);
        res.json({
            token
        });
    } else {
        res.status(403).json({
            message: "Credentials are incorrect"
        });
    }
});
app.post("/api/v1/txn/sign", async (req, res) => {
    const serializedTransaction = req.body.message;
    const tx = Transaction.from(Buffer.from(serializedTransaction));
    const user = await userModel.find({
        where: {
            _id: ""
        }
    });
    const privateKey = user.privateKey;
    const keypair = new Keypair.fromSecretKey(bs58.default.decode(privateKey));
    const { blockhash } = await connection.getLatestBlockhash();
    tx.blockhash = blockhash;
    tx.feePayer = keypair.publicKey;
    tx.sign(keypair);
    const signature = await connection.sendTransaction(tx, [keypair]);
    console.log(signature);
    res.json({
        message: "Sign Up"
    });
});
// app.get("/api/v1/txn", (req, res) => {
//     res.json({
//         message: "Sign Up"
//     });
// });
app.listen(3000, () => {
    console.log("Started at 3000");
});