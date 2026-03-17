(function (opts) {

    if ( "content" in document.createElement("template") ) {

        const controls = document.getElementById("controls");
        const wave_control_template = document.getElementById("wave_shape");
        const tune_control_template = document.getElementById("wave_tune");

        opts.oscs.forEach( ( osc ) => {
            console.log("»»»", osc, osc.inst)
            let wave_clone = document.importNode(wave_control_template.content, true);
            let tune_clone = document.importNode(tune_control_template.content, true);

            wave_clone.osc = tune_clone.osc = osc;
            console.log( '»»/',wave_clone );

            wave_clone.addEventListener('change', (e, val) => {
                console.log( e, val );
            });

            tune_clone.addEventListener('change', (e, val) => {
                console.log( e, val );
            });

            controls.appendChild(wave_clone);
            controls.appendChild(tune_clone);
        });
    }
})(opts);