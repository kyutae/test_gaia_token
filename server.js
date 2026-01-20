import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { Horizon, Keypair, Networks, TransactionBuilder, Asset, Operation } from 'stellar-sdk';

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

// Load keys from .env
const ISSUER_SECRET = process.env.ISSUER_SECRET_KEY;
const DISTRIBUTOR_SECRET = process.env.DISTRIBUTOR_SECRET_KEY;
// Parse defaults from env
const DEFAULT_MINT_AMOUNT = process.env.DEFAULT_MINT_AMOUNT || '100000';
const DEFAULT_DIST_AMOUNT = process.env.DEFAULT_DIST_AMOUNT || '100';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;

const HORIZON_URL = process.env.PI_HORIZON_URL || 'https://horizon-testnet.stellar.org'; // Default to Stellar Testnet if not provided, change to Pi Horizon if known

// Initialize Stellar Server
const server = new Horizon.Server(HORIZON_URL);
// Pi Network Configuration
const NETWORK_PASSPHRASE = "Pi Testnet";
const HOME_DOMAIN = process.env.HOME_DOMAIN;

console.log(`Connected to Horizon: ${HORIZON_URL} with Passphrase: ${NETWORK_PASSPHRASE}`);

// If connected to Pi, you might need:
// const NETWORK_PASSPHRASE = "Pi Testnet"; 

console.log(`Connected to Horizon: ${HORIZON_URL}`);

// --- Helper Functions ---

async function loadAccount(secret) {
    try {
        const keypair = Keypair.fromSecret(secret);
        const account = await server.loadAccount(keypair.publicKey());
        return { account, keypair };
    } catch (e) {
        console.error("Error loading account:", e);
        throw new Error("Failed to load account. Check secret key and network connection.");
    }
}

// --- API Endpoints ---

// 0. Verify Password
app.post('/api/verify-pwd', (req, res) => {
    const { password } = req.body;

    if (!ADMIN_PASSWORD) {
        return res.status(500).json({ error: "Server misconfiguration: Password not set." });
    }

    if (password === ADMIN_PASSWORD) {
        res.json({ success: true });
    } else {
        res.status(401).json({ success: false, error: "Invalid password" });
    }
});

// 1. Issue Token (Minting)
// Flow: Issuer sends GAIA tokens to Inspector/Distributor.
// Pre-requisite: Distributor must trust the Issuer's Asset.
app.post('/api/issue-token', async (req, res) => {
    // Amount is now fixed from env
    const amount = DEFAULT_MINT_AMOUNT;

    if (!ISSUER_SECRET || !DISTRIBUTOR_SECRET) {
        return res.status(500).json({ error: "Server misconfiguration: Missing keys." });
    }

    try {
        const issuer = await loadAccount(ISSUER_SECRET);
        const distributor = await loadAccount(DISTRIBUTOR_SECRET);

        const gaiaAsset = new Asset('GAIA', issuer.keypair.publicKey());

        // In a real app, we'd check balances or trustlines here.

        const transaction = new TransactionBuilder(issuer.account, {
            fee: '100', // standard fee
            networkPassphrase: NETWORK_PASSPHRASE
        })
            .addOperation(Operation.payment({
                destination: distributor.keypair.publicKey(),
                asset: gaiaAsset,
                amount: amount.toString(),
            }))
            .setTimeout(30)
            .build();

        transaction.sign(issuer.keypair);

        const result = await server.submitTransaction(transaction);
        res.json({ success: true, hash: result.hash, message: `Issued ${amount} GAIA to Distributor (System Default)` });

    } catch (error) {
        console.error("Issue Token Error:", error);
        res.status(500).json({ error: error.message || "Failed to issue token" });
    }
});

// 2. Distribute Token (Fixed Amount)
// Flow: Distributor sends GAIA tokens to a User address (Fixed Amount).
app.post('/api/distribute-token', async (req, res) => {
    const { destination } = req.body;
    // Amount is now fixed from env
    const amount = DEFAULT_DIST_AMOUNT;

    if (!DISTRIBUTOR_SECRET || !ISSUER_SECRET) {
        return res.status(500).json({ error: "Server misconfiguration: Missing keys." });
    }

    try {
        const distributor = await loadAccount(DISTRIBUTOR_SECRET);
        const issuerKeyPair = Keypair.fromSecret(ISSUER_SECRET); // To derive Public Key for Asset

        const gaiaAsset = new Asset('GAIA', issuerKeyPair.publicKey());

        const transaction = new TransactionBuilder(distributor.account, {
            fee: '100',
            networkPassphrase: NETWORK_PASSPHRASE
        })
            .addOperation(Operation.payment({
                destination: destination,
                asset: gaiaAsset,
                amount: amount.toString(),
            }))
            .setTimeout(30)
            .build();

        transaction.sign(distributor.keypair);

        const result = await server.submitTransaction(transaction);
        res.json({ success: true, hash: result.hash, message: `Distributed ${amount} GAIA to ${destination} (System Default)` });

    } catch (error) {
        console.error("Distribute Token Error:", error);
        res.status(500).json({ error: error.message || "Failed to distribute token" });
    }
});

// 3. Transfer Token (Arbitrary Amount)
// Flow: Distributor sends Arbitrary Amount of GAIA tokens to a User address.
app.post('/api/transfer-token', async (req, res) => {
    const { destination, amount } = req.body;

    if (!DISTRIBUTOR_SECRET || !ISSUER_SECRET) {
        return res.status(500).json({ error: "Server misconfiguration: Missing keys." });
    }

    if (!amount || parseFloat(amount) <= 0) {
        return res.status(400).json({ error: "Invalid amount." });
    }

    try {
        const distributor = await loadAccount(DISTRIBUTOR_SECRET);
        const issuerKeyPair = Keypair.fromSecret(ISSUER_SECRET); // To derive Public Key for Asset

        const gaiaAsset = new Asset('GAIA', issuerKeyPair.publicKey());

        const transaction = new TransactionBuilder(distributor.account, {
            fee: '100',
            networkPassphrase: NETWORK_PASSPHRASE
        })
            .addOperation(Operation.payment({
                destination: destination,
                asset: gaiaAsset,
                amount: amount.toString(),
            }))
            .setTimeout(30)
            .build();

        transaction.sign(distributor.keypair);

        const result = await server.submitTransaction(transaction);
        res.json({ success: true, hash: result.hash, message: `Transferred ${amount} GAIA to ${destination}` });

    } catch (error) {
        console.error("Transfer Token Error:", error);
        res.status(500).json({ error: error.message || "Failed to transfer token" });
    }
});

const PORT = 3000;
app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});
