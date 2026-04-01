/* --- VARIABLES GLOBALES --- */
let btcBalance = 0;
let totalBtcMined = 0;
let totalClicks = 0;
let clickValue = 0.0000000001;
let clickUpgradeCost = 0.0000001;
let boughtBonuses = {};
let buyQuantity = 1; 

/* --- UPGRADES DATABASE --- */
const upgrades = [
    { id: 'basic', name: 'Basic Miner', baseCost: 0.00000001, gain: 0.0000000001, count: 0 },
    { id: 'multi', name: 'Multi-Core CPU', baseCost: 0.00000008, gain: 0.0000000006, count: 0 },
    { id: 'gpu_entry', name: 'Entry-Level GPU', baseCost: 0.00000064, gain: 0.0000000036, count: 0 },
    { id: 'gpu_gaming', name: 'Gaming GPU', baseCost: 0.00000512, gain: 0.0000000216, count: 0 },
    { id: 'dual_gpu', name: 'Dual GPU Rig', baseCost: 0.00004096, gain: 0.0000001296, count: 0 },
    { id: 'rig_6', name: '6-GPU Mining Rig', baseCost: 0.00032768, gain: 0.0000007776, count: 0 },
    { id: 'asic_1', name: 'ASIC Miner Mk I', baseCost: 0.00262144, gain: 0.0000046656, count: 0 },
    { id: 'asic_2', name: 'ASIC Miner Mk II', baseCost: 0.02097152, gain: 0.0000279936, count: 0 },
    { id: 'liquid', name: 'Liquid Cooling System', baseCost: 0.16777216, gain: 0.0001679616, count: 0 },
    { id: 'server', name: 'Server Rack Unit', baseCost: 1.34217728, gain: 0.0010077696, count: 0 },
    { id: 'mini_data', name: 'Mini Data Center', baseCost: 10.73741824, gain: 0.0060466176, count: 0 },
    { id: 'transfo', name: 'Power Transformer', baseCost: 85.89934592, gain: 0.0362797056, count: 0 },
    { id: 'farm', name: 'Industrial Farm', baseCost: 687.19476736, gain: 0.2176782336, count: 0 }
];

/* --- PERKS DATABASE --- */
const perksData = [
    { id: 'p1', name: 'Tiny Miner Boost', price: 0.000001, desc: '+25% Basic Miner', target: 'basic', mult:0.25, condition: () => upgrades[0].count >= 10 },
    { id: 'p2', name: 'Basic Miner Overclock', price: 0.000003, desc: '+50% Basic Miner', target: 'basic', mult: 0.50, condition: () => upgrades[0].count >= 25 },
    { id: 'p3', name: 'Mega Miner Upgrade', price: 0.00001, desc: '+100% Basic Miner', target: 'basic', mult: 1.0, condition: () => upgrades[0].count >= 50 },
    { id: 'p4', name: 'CPU Core Booster', price: 0.00002, desc: '+25% Multi-Core CPU', target: 'multi', mult: 0.25, condition: () => upgrades[1].count >= 10 },
    { id: 'p5', name: 'CPU Turbo Charge', price: 0.00005, desc: '+50% Multi-Core CPU', target: 'multi', mult: 0.50, condition: () => upgrades[1].count >= 25 },
    { id: 'p7', name: 'GPU Efficiency Chip', price: 0.0003, desc: '+25% Entry-Level GPU', target:'gpu_entry', mult: 0.25, condition: () => upgrades[2].count >= 10 },
    { id: 'p33', name: 'Global Boost I', price: 250000, desc: '+5% Global Power', target: 'global', mult:0.05, condition: () => totalBtcMined >= 1000000 },
    { id: 'p45', name: 'Click Power Boost', price: 5000000000, desc: 'Clicking Power +200%', target:'click', mult: 2.0, condition: () => totalClicks >= 10000 }
];

/* --- LOGIQUE DE CALCUL --- */
function getBatchCost(baseCost, count, qty) {
    let total = 0;
    for(let i = 0; i < qty; i++) {
        total += baseCost * Math.pow(1.10, count + i);
    }
    return total;
}

function calculateTotalBPS() {
    let globalMult = 1;
    perksData.forEach(p => { if (boughtBonuses[p.id] && p.target === 'global') globalMult += p.mult; });
    let total = 0;
    upgrades.forEach(u => {
        let uMult = 1;
        perksData.forEach(p => { if (boughtBonuses[p.id] && p.target === u.id) uMult += p.mult; });
        total += (u.gain * u.count * uMult);
    });
    return total * globalMult;
}

/* --- AFFICHAGE --- */
const balanceDisplay = document.getElementById('btc-balance');
const btcPerSecDisplay = document.getElementById('btc-per-sec');
const upClickBtn = document.getElementById('upgrade-click-btn');
const upClickCostLabel = document.getElementById('click-upgrade-cost');
const btcButton = document.getElementById('btc-logo-btn');
const bonusesContainer = document.getElementById('bonuses-container');
const perksModal = document.getElementById('perks-modal');
const ownedPerksList = document.getElementById('owned-perks-list');

function updateDisplay() {
    const currentBPS = calculateTotalBPS();
    balanceDisplay.innerText = btcBalance.toFixed(10);
    btcPerSecDisplay.innerText = currentBPS.toFixed(10);
    upClickCostLabel.innerText = clickUpgradeCost.toFixed(10);
    upClickBtn.disabled = (btcBalance < clickUpgradeCost);
    
    upgrades.forEach((item, index) => {
        const btn = document.getElementById(`btn-${item.id}`);
        if (!btn) return;
        const info = document.getElementById(`info-${item.id}`);
        const countLabel = document.getElementById(`count-${item.id}`);
        
        const discovered = (index === 0 || (upgrades[index - 1] && upgrades[index - 1].count > 0));
        
        if (discovered) {
            btn.classList.remove('locked');
            const totalCost = getBatchCost(item.baseCost, item.count, buyQuantity);
            const pClass = (btcBalance < totalCost) ? "insufficient-funds" : "";
            
            let uMult = 1;
            perksData.forEach(p => { if(boughtBonuses[p.id] && p.target === item.id) uMult += p.mult; });
            
            info.innerHTML = `
                <span class="up-name">${item.name}</span>
                <span class="up-cost ${pClass}">COST: ${totalCost.toFixed(10)} BTC</span>
                <span class="up-desc">+${(item.gain * uMult).toFixed(10)} BTC/S</span>
            `;
            countLabel.innerText = "X" + item.count;
            btn.disabled = (btcBalance < totalCost);
        } else {
            btn.classList.add('locked');
            info.innerHTML = `<span class="up-name">??????</span><span class="up-cost">COST: ?</span>`;
            countLabel.innerText = "";
            btn.disabled = true;
        }
    });
    renderPerksShop();
}

/* --- BOUTONS QUANTITÉ --- */
document.querySelectorAll('.buy-qty-btn').forEach(btn => {
    btn.onclick = () => {
        document.querySelectorAll('.buy-qty-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        buyQuantity = parseInt(btn.getAttribute('data-qty'));
        updateDisplay();
    };
});

/* --- BOUTON CLIC --- */
btcButton.onclick = (e) => { 
    let m = 1;
    if (boughtBonuses['p45']) m += 2.0; 
    let val = clickValue * m;
    
    btcBalance += val; 
    totalBtcMined += val;
    totalClicks += 1;

    const float = document.createElement('div');
    float.className = 'click-float';
    float.innerText = `+${val.toFixed(10)} BTC`;
    float.style.left = `${e.clientX}px`;
    float.style.top = `${e.clientY}px`;
    document.body.appendChild(float);
    setTimeout(() => float.remove(), 2000);
    
    updateDisplay();
};

/* --- SYSTÈME D'ACHAT --- */
function buyUpgrade(idx) {
    let itm = upgrades[idx];
    const totalCost = getBatchCost(itm.baseCost, itm.count, buyQuantity);
    
    if (itm && btcBalance >= totalCost) {
        btcBalance -= totalCost;
        itm.count += buyQuantity;
        updateDisplay();
        saveGame(); 
    }
}

upClickBtn.onclick = () => {
    if (btcBalance >= clickUpgradeCost) {
        btcBalance -= clickUpgradeCost;
        clickValue *= 2; 
        clickUpgradeCost *= 10;
        updateDisplay(); 
        saveGame();
    }
};

/* --- PERKS SHOP --- */
function renderPerksShop() {
    const availablePerks = perksData.filter(p => !boughtBonuses[p.id] && p.condition());
    
    if (availablePerks.length === 0) {
        if (!bonusesContainer.querySelector('.bonus-placeholder')) {
            bonusesContainer.innerHTML = '<div class="bonus-placeholder">[ NO_PERKS_AVAILABLE ]</div>';
        }
        return;
    }

    const currentPerkButtons = bonusesContainer.querySelectorAll('.perk-btn-item');
    if (currentPerkButtons.length !== availablePerks.length) {
        bonusesContainer.innerHTML = ""; 
        availablePerks.forEach(p => {
            const pBtn = document.createElement('button');
            pBtn.className = 'manual-btn perk-btn-item'; 
            pBtn.id = `perk-btn-${p.id}`;
            pBtn.style.cssText = "min-height: auto; padding: 10px; width: auto; font-size: 0.45rem; margin: 0 5px; cursor: pointer; border: 1px solid #00ff41;";
            
            pBtn.onclick = (e) => { 
                if(btcBalance >= p.price) { 
                    btcBalance -= p.price; 
                    boughtBonuses[p.id] = true; 
                    updateDisplay(); 
                    saveGame();
                } 
            };
            bonusesContainer.appendChild(pBtn);
        });
    }

    availablePerks.forEach(p => {
        const pBtn = document.getElementById(`perk-btn-${p.id}`);
        if (pBtn) {
            const canAfford = btcBalance >= p.price;
            const priceClass = canAfford ? "" : "insufficient-funds";
            pBtn.innerHTML = `<span style="color:#fff">${p.name}</span><br><span class="${priceClass}">${p.price.toFixed(8)} BTC</span><br><span style="color:#008822; font-size:0.35rem">${p.desc}</span>`;
            pBtn.disabled = !canAfford;
        }
    });
}

/* --- SYSTÈME DE SAUVEGARDE --- */
function saveGame() {
    const gameState = {
        btcBalance: btcBalance,
        totalBtcMined: totalBtcMined,
        totalClicks: totalClicks,
        clickValue: clickValue,
        clickUpgradeCost: clickUpgradeCost,
        boughtBonuses: boughtBonuses,
        upgradesCount: upgrades.map(u => ({ id: u.id, count: u.count }))
    };
    localStorage.setItem("cryptoClickerSave", JSON.stringify(gameState));
}

function loadGame() {
    const savedData = localStorage.getItem("cryptoClickerSave");
    if (!savedData) return;

    try {
        const data = JSON.parse(savedData);
        btcBalance = data.btcBalance || 0;
        totalBtcMined = data.totalBtcMined || 0;
        totalClicks = data.totalClicks || 0;
        clickValue = data.clickValue || 0.0000000001;
        clickUpgradeCost = data.clickUpgradeCost || 0.0000001;
        boughtBonuses = data.boughtBonuses || {};

        if (data.upgradesCount) {
            data.upgradesCount.forEach(savedU => {
                const uRef = upgrades.find(u => u.id === savedU.id);
                if (uRef) uRef.count = savedU.count;
            });
        }
    } catch (e) {
        console.error("Erreur de chargement", e);
    }
}

/* --- SYSTÈME DE CLÉ DE SAUVEGARDE (EXPORT/IMPORT) --- */
document.getElementById('export-btn').onclick = () => {
    const gameState = {
        btcBalance: btcBalance,
        totalBtcMined: totalBtcMined,
        totalClicks: totalClicks,
        clickValue: clickValue,
        clickUpgradeCost: clickUpgradeCost,
        boughtBonuses: boughtBonuses,
        upgradesCount: upgrades.map(u => ({ id: u.id, count: u.count }))
    };
    const encodedKey = btoa(JSON.stringify(gameState));
    prompt("Copiez votre clé de sauvegarde :", encodedKey);
};

document.getElementById('import-btn').onclick = () => {
    const key = prompt("Collez votre clé de sauvegarde :");
    if (key) {
        try {
            const data = JSON.parse(atob(key));
            btcBalance = data.btcBalance || 0;
            totalBtcMined = data.totalBtcMined || 0;
            totalClicks = data.totalClicks || 0;
            clickValue = data.clickValue || 0.0000000001;
            clickUpgradeCost = data.clickUpgradeCost || 0.0000001;
            boughtBonuses = data.boughtBonuses || {};
            if (data.upgradesCount) {
                data.upgradesCount.forEach(savedU => {
                    const uRef = upgrades.find(u => u.id === savedU.id);
                    if (uRef) uRef.count = savedU.count;
                });
            }
            saveGame();
            updateDisplay();
            alert("Sauvegarde importée !");
        } catch (e) {
            alert("Clé invalide !");
        }
    }
};

/* --- INITIALISATION --- */
function createShop() {
    const list = document.getElementById('upgrade-list');
    list.innerHTML = "";
    upgrades.forEach((item, index) => {
        const btn = document.createElement('button');
        btn.id = `btn-${item.id}`;
        btn.className = 'upgrade-btn';
        btn.innerHTML = `<div class="up-info" id="info-${item.id}"></div><div class="up-count" id="count-${item.id}"></div>`;
        btn.onclick = () => buyUpgrade(index);
        list.appendChild(btn);
    });
}

createShop();
loadGame(); 
updateDisplay();

/* --- BOUCLES --- */
setInterval(() => { 
    let bps = calculateTotalBPS();
    if (bps > 0) { 
        btcBalance += (bps / 10); 
        totalBtcMined += (bps / 10); 
        updateDisplay(); 
    } 
}, 100);

setInterval(saveGame, 1000);

/* --- GESTION MODAL PERKS --- */
document.getElementById('my-perks-btn').onclick = () => {
    perksModal.style.display = "flex";
    ownedPerksList.innerHTML = "";
    const keys = Object.keys(boughtBonuses);
    
    if (keys.length === 0) {
        ownedPerksList.innerHTML = '<p style="font-size: 0.5rem; color: #004411; text-align:center; width:100%; margin-top:20px;">[ NO_ACTIVE_PERKS_FOUND ]</p>';
    } else {
        keys.forEach(id => {
            const perkInfo = perksData.find(p => p.id === id);
            if (perkInfo) {
                const div = document.createElement('div');
                div.className = 'manual-btn'; 
                div.style.cssText = "margin-bottom: 15px; cursor: default; width: 100%;";
                
                div.innerHTML = `
                    <span class="m-name" style="color:#fff">${perkInfo.name}</span>
                    <span class="m-cost" style="color:#00ff41">STATUS: ACTIVE</span>
                    <span class="m-desc">${perkInfo.desc}</span>
                `;
                ownedPerksList.appendChild(div);
            }
        });
    }
};

document.getElementById('close-perks').onclick = () => perksModal.style.display = "none";
window.onbeforeunload = () => { saveGame(); };