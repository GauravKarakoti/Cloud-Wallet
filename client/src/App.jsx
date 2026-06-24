import './App.css';
import { useState } from 'react';
import { Transaction, SystemProgram, PublicKey, LAMPORTS_PER_SOL, Connection } from "@solana/web3.js";
import axios from "axios";

const connection = new Connection(import.meta.env.VITE_ALCHEMY_URL);
const BACKEND_URL = import.meta.env.VITE_BACKEND_URL;

function App() {
  const [token, setToken] = useState(localStorage.getItem("token") || "");
  const [publicKey, setPublicKey] = useState(localStorage.getItem("publicKey") || "");
  const [isLoginView, setIsLoginView] = useState(true);
  
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [amount, setAmount] = useState("");
  const [toAddress, setToAddress] = useState("");
  const [status, setStatus] = useState("");

  const handleAuth = async (e) => {
    e.preventDefault();
    setStatus("Processing...");
    try {
      const endpoint = isLoginView ? "/api/v1/signin" : "/api/v1/signup";
      const res = await axios.post(`${BACKEND_URL}${endpoint}`, { username, password });
      
      if (isLoginView) {
        setToken(res.data.token);
        setPublicKey(res.data.publicKey);
        localStorage.setItem("token", res.data.token);
        localStorage.setItem("publicKey", res.data.publicKey);
        setStatus("");
      } else {
        setStatus("Vault initialized! Please log in.");
        setIsLoginView(true);
      }
    } catch (err) {
      setStatus("Error: " + (err.response?.data?.message || err.message));
    }
  };

  async function sendSol() {
    setStatus("Constructing transaction...");
    try {
      const fromPubkey = new PublicKey(publicKey);
      const toPubkey = new PublicKey(toAddress);
      
      const ix = SystemProgram.transfer({
        fromPubkey: fromPubkey,
        toPubkey: toPubkey,
        lamports: parseFloat(amount) * LAMPORTS_PER_SOL
      });
      
      const tx = new Transaction().add(ix);
      const { blockhash } = await connection.getLatestBlockhash();
      tx.recentBlockhash = blockhash;
      tx.feePayer = fromPubkey;
      
      const serializedTx = tx.serialize({
        requireAllSignatures: false,
        verifySignatures: false
      });

      setStatus("Awaiting secure backend signature...");
      const res = await axios.post(`${BACKEND_URL}/api/v1/txn/sign`, {
        message: Array.from(serializedTx),
        retry: false
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      setStatus(`Success! Signature: ${res.data.signature}`);
    } catch (err) {
      setStatus("Transaction Failed: " + err.message);
    }
  }

  const logout = () => {
    setToken("");
    setPublicKey("");
    localStorage.removeItem("token");
    localStorage.removeItem("publicKey");
  };

  if (!token) {
    return (
      <div className="container deep-slate">
        <div className="card glowing-border">
          <h2>{isLoginView ? "Access Vault" : "Initialize Vault"}</h2>
          <form onSubmit={handleAuth} className="auth-form">
            <input type="text" placeholder="Username" value={username} onChange={e => setUsername(e.target.value)} required />
            <input type="password" placeholder="Password" value={password} onChange={e => setPassword(e.target.value)} required />
            <button type="submit" className="primary-btn">{isLoginView ? "Decrypt & Enter" : "Generate Keys"}</button>
          </form>
          <p onClick={() => setIsLoginView(!isLoginView)} className="toggle-link">
            {isLoginView ? "Need a vault? Sign up" : "Already have a vault? Log in"}
          </p>
          {status && <p className="status">{status}</p>}
        </div>
      </div>
    );
  }

  return (
    <div className="container deep-slate">
      <div className="card glowing-border">
        <h2>Transfer Protocol</h2>
        <div className="key-display">
          <span>Source:</span>
          <code>{publicKey.slice(0, 6)}...{publicKey.slice(-6)}</code>
        </div>
        <input type='number' placeholder='Amount (SOL)' value={amount} onChange={e => setAmount(e.target.value)} />
        <input type='text' placeholder='Destination Address' value={toAddress} onChange={e => setToAddress(e.target.value)} />
        <button onClick={sendSol} className="primary-btn">Execute Swap</button>
        {status && <p className="status">{status}</p>}
        <button onClick={logout} className="secondary-btn">Lock Vault</button>
      </div>
    </div>
  );
}

export default App;