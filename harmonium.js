(function() {
    if ("content" in document.createElement("template")) {

    }

    const opts = {
        oscs: [
            {
                voice: "triangle",
                tune: 1.5
            },
            {
                voice: "sine",
                tune: 1.25
            },
            {
                voice: "sine",
                tune: 1
            },
            {
                voice: "square",
                tune: 0.5
            }
        ],
        scale: {
            western: {
                'a':261.63, 'w':277.18, 's':293.66, 'e':311.13, 'd':329.63, 'f':349.23, 't':369.99, 'g':392.00, 'y':415.30, 'h':440.00, 'u':466.16, 'j':493.88, 'k':523.25
            }
        },
        bellows_decay: 0.75,
        angle_factor: 0.3,
    };

    let audioCtx, masterGain, bellows = 0, lastAngle = 0;
    let activeOscs = {};

    // Automatic initialization on first interaction
    const initAudio = () => {
        if (audioCtx) return;
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        masterGain = audioCtx.createGain();
        masterGain.gain.value = 0;
        masterGain.connect(audioCtx.destination);
        document.getElementById('status-tip').innerText = "Audio Active - Ready to play";
    };

    window.addEventListener('mousedown', initAudio);
    window.addEventListener('keydown', initAudio);

    const socket = new WebSocket('ws://localhost:8765');
    socket.onmessage = (event) => {
        const data = JSON.parse(event.data);
        const angle = data.angle;
        document.getElementById('angle-display').innerText = `Lid Angle: ${angle.toFixed(1)}°`;
        
        if (lastAngle !== 0) {
            let change = (lastAngle - angle) * opts.angle_factor; 
            if (change > 0) {
                bellows = bellows + (change); 
            } else {
                bellows *= opts.bellows_decay; 
            }
        }
        lastAngle = angle;
    };

    const step = (ts) => {
        bellows *= opts.bellows_decay; 
        document.getElementById('fill').style.width = (bellows * 100) + "%";
        if (masterGain) masterGain.gain.setTargetAtTime(bellows, audioCtx.currentTime, 1);
        requestAnimationFrame(step);
    };
    requestAnimationFrame(step)

    window.onkeydown = (e) => {
        const key = e.key.toLowerCase();
        if (opts.scale.western[key] && !activeOscs[key] && audioCtx) {

            let oscs = [];
            const g = audioCtx.createGain();
            g.gain.value = 0.25;                 
            g.connect(masterGain);
            
            opts.oscs.forEach( (def, index)=> {                    
                let inst = opts.oscs[index].instance = audioCtx.createOscillator();
                inst.type = def.voice;
                inst.frequency.value = opts.scale.western[key] * def.tune;
                inst.connect(g);
                inst.start();
                oscs.push(inst);
            });

            activeOscs[key] = {oscs: oscs, gain: g};
            const el = document.getElementById(`key-${key}`).classList.add('active');
        }
    };

    window.onkeyup = (e) => {
        const key = e.key.toLowerCase();
        if (activeOscs[key]) {
            activeOscs[key].oscs.forEach(o => o.stop());
            delete activeOscs[key];
            const el = document.getElementById(`key-${key}`);
            if(el) el.classList.remove('active');
        }
    };
})();
