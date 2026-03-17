(function(opts, createReverbFromURL) {

    let audioCtx, masterGain, bellows = 0, lastAngle = 0;
    let activeOscs = {};
    let oscs = [];
    function easeOutQuart(x) {
       return 1 - Math.pow(1 - x, 4);
    }

    // Automatic initialization on first interaction
    const initAudio = () => {
        if (audioCtx) return;
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        reverbjs.extend(audioCtx);
        masterGain = audioCtx.createGain();
        masterGain.gain.value = 0;
        masterGain.connect(audioCtx.destination);
        document.getElementById('status-tip').innerText = "Audio Active - Ready to play";

        const g = audioCtx.createGain();
        g.gain.value = 0.25;                 
        g.connect(masterGain);

        // Load impulse response from URL
        const reverbNode = audioCtx.createReverbFromUrl('http://reverbjs.org/Library/InsidePiano.m4a', () => {
            reverbNode.connect(audioCtx.destination);
        });
        opts.oscs.forEach( (def, index) => {     
            let inst = audioCtx.createOscillator();
            console.log(inst);
            inst.type = def.voice;
            inst.connect(g);
            inst.start();
            oscs[index] = inst;
        });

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
                bellows = easeOutQuart( bellows ); 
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
    requestAnimationFrame(step);

    window.onkeydown = (e) => {
        const key = e.key.toLowerCase();
        if (opts.scale.western[key] && !activeOscs[key] && audioCtx) {

            
            oscs.forEach( (osc, index) => {     
                osc.frequency.value = opts.scale.western[key] * opts.oscs[index].tune;
            });

            activeOscs[key] = {oscs: oscs};

            const el = document.getElementById(`key-${key}`).classList.add('active');
        }
    };

    window.onkeyup = (e) => {
        const key = e.key.toLowerCase();
        if (activeOscs[key]) {
            delete activeOscs[key];
            const el = document.getElementById(`key-${key}`);
            if(el) el.classList.remove('active');
        }
    };
})(opts);
