import './App.css'
import { Transaction, SystemProgram, PublicKey, LAMPORTS_PER_SOL, Connection } from "@solana/web3.js"
import axios from "axios";

const connection = new Connection(import.meta.env.VITE_ALCHEMY_URL);
const fromPubkey = new PublicKey("");
const BACKEND_URL = import.meta.env.VITE_BACKEND_URL;
function App() {
  async function sendSol() {
    const ix = SystemProgram.transfer({
      fromPubkey: fromPubkey,
      toPubkey: new PublicKey(""),
      lamports: 0.01 * LAMPORTS_PER_SOL
    })
    const tx = new Transaction().add(ix);
    const { blockhash } = await connection.getLatestBlockhash();
    tx.recentBlockhash = blockhash;
    tx.feePayer = fromPubkey;
    // convert the transaction to a bunch of bytes
    const serializedTx = tx.serialize({
      requireAllSignatures: false,
      verifySignatures: false
    });
    console.log(serializedTx);
    await axios.post(`${BACKEND_URL}/api/v1/txn/sign`, {
      message: serializedTx,
      retry: false
    });
  }
  return <div>
    <input type='text' placeholder='Amount'></input>
    <input type='text' placeholder='Address'></input>
    <button onClick={sendSol}>Submit</button>
  </div>
}

export default App
