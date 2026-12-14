const CALIBRATE = true;
const CAMPUS_CENTER = {lat: 34.2400, lng: -118.5290};
const MAP_ZOOM = 17;
const HIGH_SCORE = "highScore"

// The five quiz locations. Four are your choice, one is the professor's.
// TODO: replace every bounds value with real coordinates from calibration mode.
// north/south = latitude of the top/bottom edge, east/west = longitude of the right/left edge.
const locations = [
    {name: "University Library",        
        bounds: {north: 34.24039156868722, south: 34.23980352000297, east: -118.52863742877902, west: -118.53000269867724}
    },
    {name: "University Student Union",  
        bounds: {north: 34.240250976562784, south: 34.239268687768934, east: -118.5252775533782, west: -118.52722483703795}
    },
    {name: "SRC",                       
        bounds: {north: 34.24051040532425, south: 34.23947490284563, east: -118.52464723425221, west: -118.52517831161396}
    },
    {name: "Jacaranda Hall",            
        bounds: {north: 34.24206252655036, south: 34.24105808567826, east: -118.52786052064761, west: -118.52932232449689}
    },
    {name: "Police Services",      
        bounds: {north: 34.23906095321527, south: 34.238539868571095, east: -118.5329631624662, west: -118.53368467665969}
    }
];

let map;
let currentIndex = 0;
let correctCount = 0;
let seconds = 0;
let timerId;

const mapElement = document.getElementById("map");
const logElement = document.getElementById("log");
const resultElement = document.getElementById("result");
const timerElement = document.getElementById("timer");
const bestElement = document.getElementById("best");
const playAgainButton = document.getElementById("playAgain");

playAgainButton.addEventListener("click", () => location.reload());

// Map setup (called by the Google Maps script)

function initMap() {
    map = new google.maps.Map(mapElement, {
        center: CAMPUS_CENTER,
        zoom: MAP_ZOOM,
        mapTypeId: "satellite",
        disableDefaultUI: true,
        gestureHandling: "none",
        scrollWheel: false,
        zoomControl: false,
        disableDoubleClickZoom: true,  // double click must NOT zoom, we use it to answer
        keyboardShortcuts: false,      // no arrow-key panning or +/- zoom
        // Hide place labels so the map does not give away the answers
    });
        const allBounds = new google.maps.LatLngBounds();
        locations.forEach(loc => {
            allBounds.extend({lat: loc.bounds.north, lng: loc.bounds.east});
            allBounds.extend({lat: loc.bounds.south, lng: loc.bounds.west});
        });
        map.fitBounds(allBounds, 40);
        map.addListener("dblclick", handleDoubleClick);
        showBestScore();
        startTimer();
        askQuestion();
}

function startTimer() {
    timerId = setInterval(() => { seconds++; timerElement.textContent = seconds; }, 1000);
    }

function loadBest() {
    try {
        return JSON.parse(localStorage.getItem(HIGH_SCORE));
    } catch (e) {
        return null;
    }
}

function isBetter(newScore, oldScore) {
    return !oldScore ||
        newScore.correct > oldScore.correct ||
        (newScore.correct === oldScore.correct && newScore.seconds < oldScore.seconds);
}

function showBestScore() {
    const best = loadBest();
    if (best) {
        bestElement.textContent = best.correct + "/" + locations.length + " in " + best.seconds + "s";
    }
}

function saveIfBest(score) {
    if (isBetter(score, loadBest())) {
        localStorage.setItem(HIGH_SCORE, JSON.stringify(score));
        showBestScore();
        return true;
    }
    return false;
}
// Quiz logic

// Function to show the next "Where is" prompt
function askQuestion() {
    const prompt = document.createElement("div");
    prompt.className = "question";
    prompt.textContent = "Where is " + locations[currentIndex].name + "?";
    logElement.appendChild(prompt);
}

// Double click function
function handleDoubleClick(event) {
    console.log(event.latLng.lat(), event.latLng.lng()); // TEMP TESTER
    if (currentIndex >= locations.length) {
        return;
    }

    const b = locations[currentIndex].bounds;

    const bounds = new google.maps.LatLngBounds (
        {lat: b.south, lng: b.west},
        {lat: b.north, lng: b.east}
    );

    const isCorrect = bounds.contains(event.latLng);

    if (isCorrect) {
        correctCount++;
    }

    const message = document.createElement("div");
    message.className = isCorrect ? "correct" : "wrong";
    message.textContent = isCorrect ? "Your answer is correct" : "Wrong location"
    logElement.appendChild(message);

    const color = isCorrect ? "#2e8b2e" : "#ff0000"
    
    const rectangle = new google.maps.Rectangle({
        map: map,
        bounds: bounds,
        strokeColor: color,
        strokeWeight: 2,
        fillColor: color,
        fillOpacity: 0,
        map,
        bounds: b,
        clickable: false
    });
    fadeInRectangle(rectangle, 0.35);

    currentIndex++;
    if (currentIndex < locations.length) {
        askQuestion();
    } else {
        showFinalScore();
    }
}

// Animation

function fadeInRectangle(rectangle, targetOpacity) {
    let opacity = 0;
    const fadeId = setInterval(() => {
        opacity += .05;
        if (opacity >= targetOpacity) {
            opacity = targetOpacity;
            clearInterval(fadeId);
        }
        rectangle.setOptions({fillOpacity: opacity});
    }, 30);
}

function playMapEffect(className) {
    mapElement.classList.remove("shake", "glow");
    void mapElement.offsetWidth;
    mapElement.classList.add(className);
}

function showFinalScore() {
    clearInterval(timerId);

    const incorrect = locations.length - correctCount;
    resultElement.textContent = correctCount + " Correct, " + incorrect + " Inccorect";

    const isNewBest = saveIfBest({correct: correctCount, seconds: seconds});
    if (isNewBest) {
        const note = document.createElement("div");
        note.className = "Correct";
        note.textContent = " New High Score";
        logElement.appendChild(note);
    }
    playAgainButton.hidden = false;
}