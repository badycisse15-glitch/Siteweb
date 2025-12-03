// Définition des jeux de caractères
const characterSets = {
    uppercase: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
    lowercase: 'abcdefghijklmnopqrstuvwxyz',
    numbers: '0123456789',
    symbols: '!@#$%^&*()_+~`|}{[]:;?><,./-=',
    ambiguous: 'lI1O0' // Caractères faciles à confondre
};

// --- Références DOM ---
const passwordOutput = document.getElementById('passwordOutput');
const lengthRange = document.getElementById('lengthRange');
const lengthValueSpan = document.getElementById('lengthValue');
const generateButton = document.getElementById('generateButton');
const copyButton = document.getElementById('copyButton');
const strengthMeter = document.getElementById('strengthMeter');
const strengthText = document.getElementById('strengthText');
const toggleTheme = document.getElementById('toggleTheme');

const pinOutput = document.getElementById('pinOutput');
const pinLengthRange = document.getElementById('pinLengthRange');
const pinLengthValueSpan = document.getElementById('pinLengthValue');
const generatePinButton = document.getElementById('generatePinButton');
const copyPinButton = document.getElementById('copyPinButton');

const includeUppercase = document.getElementById('includeUppercase');
const includeLowercase = document.getElementById('includeLowercase');
const includeNumbers = document.getElementById('includeNumbers');
const includeSymbols = document.getElementById('includeSymbols');
const excludeAmbiguous = document.getElementById('excludeAmbiguous');

const criteriaCheckboxes = [includeUppercase, includeLowercase, includeNumbers, includeSymbols];

// --- Fonctions de Sécurité ---

/**
 * Obtient un index aléatoire cryptographiquement sécurisé.
 */
function getRandomSecureIndex(max) {
    const array = new Uint32Array(1);
    window.crypto.getRandomValues(array);
    return array[0] % max;
}

/**
 * Obtient un caractère aléatoire sécurisé d'une chaîne donnée.
 */
function getRandomChar(charSet) {
    const randomIndex = getRandomSecureIndex(charSet.length);
    return charSet[randomIndex];
}

/**
 * Mélange aléatoirement les caractères d'une chaîne (Fisher-Yates via secure index).
 */
function shuffleString(str) {
    let array = str.split('');
    const length = array.length;
    for (let i = length - 1; i > 0; i--) {
        const j = getRandomSecureIndex(i + 1);
        [array[i], array[j]] = [array[j], array[i]];
    }
    return array.join('');
}

// --- Logique d'Entropie et de Force ---

/**
 * Calcule l'entropie (force) en bits.
 */
function calculateEntropy(poolSize, length) {
    if (poolSize === 0) return 0;
    return length * Math.log2(poolSize);
}

/**
 * Met à jour visuellement le mètre de force.
 */
function updateStrengthMeter(entropy) {
    let widthPercentage = Math.min(100, (entropy / 128) * 100); 
    let color = '';
    let text = '';

    if (entropy < 60) {
        color = '#dc3545'; // Rouge (Faible)
        text = 'Faible';
    } else if (entropy < 90) {
        color = '#ffc107'; // Jaune (Moyen)
        text = 'Bon';
    } else if (entropy < 128) {
        color = '#17a2b8'; // Bleu (Très Bon)
        text = 'Très Bon';
    } else {
        color = '#28a745'; // Vert (Excellent)
        text = 'Excellent !';
        widthPercentage = 100;
    }
    
    strengthMeter.style.width = `${widthPercentage}%`;
    strengthMeter.style.backgroundColor = color;
    strengthText.textContent = `${text} (${Math.round(entropy)} bits)`;
    
    // Ajustement de la couleur du texte pour le mode sombre
    const isDarkMode = document.body.classList.contains('dark-mode');
    if (isDarkMode && entropy >= 128) {
         strengthText.style.color = '#fff';
    } else if (isDarkMode && entropy > 0) {
         strengthText.style.color = '#fff';
    } else {
         strengthText.style.color = color;
    }
}

/**
 * Fonction utilitaire pour obtenir la taille du pool de caractères utilisés.
 */
function getPoolSize() {
    let poolSize = 0;
    if (includeUppercase.checked) poolSize += characterSets.uppercase.length;
    if (includeLowercase.checked) poolSize += characterSets.lowercase.length;
    if (includeNumbers.checked) poolSize += characterSets.numbers.length;
    if (includeSymbols.checked) poolSize += characterSets.symbols.length;

    if (excludeAmbiguous.checked) {
        for (const char of characterSets.ambiguous) {
            // Décompte l'ambigu uniquement s'il fait partie des sets cochés
            if (
                (includeUppercase.checked && characterSets.uppercase.includes(char)) ||
                (includeLowercase.checked && characterSets.lowercase.includes(char)) ||
                (includeNumbers.checked && characterSets.numbers.includes(char))
            ) {
                poolSize--;
            }
        }
    }
    return poolSize;
}

// --- Fonction Principale de Génération de Mot de Passe ---

function generatePassword() {
    const length = parseInt(lengthRange.value);
    let allChars = '';
    let password = '';
    
    // 1. Déterminer le pool de caractères
    if (includeUppercase.checked) allChars += characterSets.uppercase;
    if (includeLowercase.checked) allChars += characterSets.lowercase;
    if (includeNumbers.checked) allChars += characterSets.numbers;
    if (includeSymbols.checked) allChars += characterSets.symbols;

    // 1b. Exclure les caractères ambigus
    if (excludeAmbiguous.checked) {
        for (const char of characterSets.ambiguous) {
            allChars = allChars.replace(new RegExp(char, 'g'), '');
        }
    }

    // 2. Vérification des critères
    if (allChars.length === 0) {
        passwordOutput.value = "Sélectionnez au moins un critère !";
        copyButton.innerHTML = "<i class=\"far fa-copy\"></i>";
        updateStrengthMeter(0);
        return;
    }

    // 3. Assurer l'inclusion d'au moins un de chaque type sélectionné (méthode de garantie)
    const requiredChars = [];
    if (includeUppercase.checked) requiredChars.push(getRandomChar(characterSets.uppercase.split('').filter(c => allChars.includes(c)).join('')));
    if (includeLowercase.checked) requiredChars.push(getRandomChar(characterSets.lowercase.split('').filter(c => allChars.includes(c)).join('')));
    if (includeNumbers.checked) requiredChars.push(getRandomChar(characterSets.numbers.split('').filter(c => allChars.includes(c)).join('')));
    if (includeSymbols.checked) requiredChars.push(getRandomChar(characterSets.symbols));
    
    // 4. Compléter et mélanger
    for (let i = requiredChars.length; i < length; i++) {
        password += getRandomChar(allChars);
    }
    password = shuffleString(requiredChars.join('') + password);

    // 5. Afficher et mettre à jour la force
    passwordOutput.value = password;
    copyButton.innerHTML = "<i class=\"far fa-copy\"></i>";
    
    const entropy = calculateEntropy(getPoolSize(), length);
    updateStrengthMeter(entropy);
}

// --- Fonction de Génération de PIN ---

function generatePin() {
    const length = parseInt(pinLengthRange.value);
    const charSet = characterSets.numbers; 
    let pin = '';
    
    for (let i = 0; i < length; i++) {
        pin += getRandomChar(charSet);
    }

    pinOutput.value = pin;
    copyPinButton.innerHTML = "<i class=\"far fa-copy\"></i>";
}

// --- Événements et Initialisation ---

// Gérer la bascule du thème (Dark/Light Mode)
toggleTheme.addEventListener('click', () => {
    document.body.classList.toggle('dark-mode');
    const isDarkMode = document.body.classList.contains('dark-mode');
    toggleTheme.innerHTML = isDarkMode ? '<i class="fas fa-sun"></i>' : '<i class="fas fa-moon"></i>';
    // Mettre à jour la couleur du texte de force après le changement de thème
    updateStrengthMeter(calculateEntropy(getPoolSize(), parseInt(lengthRange.value))); 
});

// Événements pour le Mot de Passe Complexe
lengthRange.addEventListener('input', () => {
    lengthValueSpan.textContent = lengthRange.value;
    generatePassword(); 
});
criteriaCheckboxes.forEach(checkbox => {
    checkbox.addEventListener('change', generatePassword);
});
excludeAmbiguous.addEventListener('change', generatePassword);
generateButton.addEventListener('click', generatePassword);

// Gérer le bouton de copie du Mot de Passe (API Clipboard fiable)
copyButton.addEventListener('click', async () => {
    const password = passwordOutput.value;
    try {
        await navigator.clipboard.writeText(password);
        copyButton.innerHTML = "<i class=\"fas fa-check\"></i> Copié !";
        setTimeout(() => {
            copyButton.innerHTML = "<i class=\"far fa-copy\"></i>";
        }, 2000);
    } catch (err) {
        // Fallback
        passwordOutput.select();
        document.execCommand('copy');
        copyButton.innerHTML = "<i class=\"fas fa-exclamation-triangle\"></i> Erreur !";
        setTimeout(() => {
            copyButton.innerHTML = "<i class=\"far fa-copy\"></i>";
        }, 3000);
    }
});

// Événements pour le Code PIN
pinLengthRange.addEventListener('input', () => {
    pinLengthValueSpan.textContent = pinLengthRange.value;
    generatePin(); 
});
generatePinButton.addEventListener('click', generatePin);

// Gérer le bouton de copie du Code PIN
copyPinButton.addEventListener('click', async () => {
    const pin = pinOutput.value;
    try {
        await navigator.clipboard.writeText(pin);
        copyPinButton.innerHTML = "<i class=\"fas fa-check\"></i> Copié !";
        setTimeout(() => {
            copyPinButton.innerHTML = "<i class=\"far fa-copy\"></i>";
        }, 2000);
    } catch (err) {
        // Fallback
        pinOutput.select();
        document.execCommand('copy');
        copyPinButton.innerHTML = "<i class=\"fas fa-exclamation-triangle\"></i> Erreur !";
        setTimeout(() => {
            copyPinButton.innerHTML = "<i class=\"far fa-copy\"></i>";
        }, 3000);
    }
});


// Générer au chargement initial
generatePassword(); 
generatePin();