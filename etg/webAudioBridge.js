/**
 * Web Audio Bridge for Enter the Gungeon (Unity 6 WebGL)
 * 
 * Features:
 * 1. Native Web Audio API DSP pipeline with zero-copy decoding.
 * 2. High-speed IndexedDB cache for sfx.pak (38.5MB persistent local cache).
 * 3. Combat polyphony voice management and duplicate-sound debouncing.
 * 4. Preloaded zero-latency in-memory cache for all core combat & movement sounds.
 * 5. Wwise-style resonant low-pass filter for muffled audio on pause / menu.
 * 6. Authentic dodge roll, footstep, and weapon variant routing.
 */
(function() {
    'use strict';

    if (window.WebAudioBridge) {
        return;
    }

    // 104 Music IDs
    var musicIDs = new Set([
        20615131, 23166287, 25553415, 27396806, 28982976, 35320487, 53676520, 63981744, 68620421, 86901557,
        106971835, 112811749, 130798924, 152596069, 158972141, 161869773, 178062546, 197771922, 215257685, 229309685,
        230455781, 237422445, 264431923, 264605306, 277200923, 280175219, 280401393, 288902312, 309847617, 311667205,
        322476413, 340427275, 345858003, 350476711, 363811150, 366067516, 375180633, 382889660, 384339435, 390504282,
        429744503, 439287876, 439834346, 442307456, 446514096, 447491560, 450215302, 454116179, 455832937, 460455914,
        466345304, 476115621, 485604823, 488094331, 489490153, 527418497, 536647156, 541539148, 549122855, 549543951,
        557539702, 566333719, 570060726, 572118340, 588810488, 594047658, 606292768, 616789478,
        652576308, 679442419, 693125061, 714901174, 716546820, 752248867, 760688802, 762150046, 772217246, 783548045,
        793937233, 796298511, 852555435, 870529634, 874462913, 881012226, 911615517, 939246193, 940012354, 942233382,
        943498174, 946487499, 948955191, 955797025, 955996696, 977010434, 982444809, 994163000, 1001481218, 1010793650,
        1022225115, 1035909114, 1057124121, 1066165456,
        3990316081, 2212127529, 440608668, 440608671, 440608670, 440608665, 3032707657, 787274165, 3647834521, 1021859616, 4257783045, 3551659418, 2615903041, 3846963375, 3172517729
    ]);

    // Core Gameplay & Combat Sounds for immediate predecoding
    var coreSFXIDs = [5003164, 8063370, 9569538, 10050083, 10299801, 11763669, 13782322, 15651212, 17918764, 21551852, 23905509, 32221287, 33900382, 35211621, 37006062, 38879185, 40938044, 41093686, 42900394, 43948637, 45274867, 46585484, 47347013, 48456862, 49322545, 58302650, 59771442, 63716047, 65691270, 65896912, 67562423, 72284646, 74059479, 74075402, 75543267, 77321339, 78156304, 80143077, 81285465, 82695532, 83595542, 88227196, 91738197, 92921246, 94061373, 96423604, 98543012, 101124516, 105299113, 105310655, 105721826, 115582343, 115735978, 117900130, 118248672, 119932327, 123957049, 125209834, 128737154, 136037731, 137150558, 142057589, 143091498, 144132381, 144380917, 144396173, 146090694, 146697081, 147807702, 151460048, 152364922, 153790320, 154200156, 154745237, 155559175, 158461512, 161641347, 161844558, 162003650, 162874657, 167729726, 173222387, 175841617, 179592280, 182619271, 185843477, 186286468, 187178996, 188996468, 189569884, 191287333, 192875976, 195424117, 199367820, 200560808, 200813580, 204511328, 205749975, 208154025, 209155351, 209708069, 211668505, 213323847, 214582631, 214982198, 216320493, 217497886, 217845561, 220044643, 221336514, 223416224, 225859784, 226630728, 228628991, 228799844, 231262612, 234650513, 235138752, 235300745, 235551330, 240274486, 241755320, 246292833, 247313180, 247706977, 251284690, 251429102, 253521667, 259496233, 260128382, 260148036, 260490644, 260557099, 264488908, 265944561, 268751427, 269382646, 271063494, 272710472, 276539461, 276696302, 277820808, 277949759, 280654602, 281327377, 283014234, 285641611, 289859536, 290538205, 291207000, 291537593, 292988338, 293330473, 295579049, 297405112, 299596677, 300489871, 301009148, 301329891, 301388213, 306342917, 308607390, 308710085, 309944784, 314653239, 315661998, 317197240, 317456123, 319314007, 321712344, 322623581, 324963611, 327502925, 327650755, 329088695, 330367495, 331040556, 331296896, 332422054, 333149873, 334432988, 336364124, 341334717, 341511377, 342987174, 343015836, 343635155, 343753328, 344547103, 346437373, 349292209, 351776554, 352829400, 356832459, 357021500, 357134883, 361614437, 362491208, 364745878, 365838333, 366345821, 373846480, 378553753, 378739003, 380285568, 381222067, 383632052, 385021336, 386352040, 389692789, 391245596, 391430981, 392282289, 393863599, 396094945, 396348544, 396351191, 398870702, 399907937, 400756397, 401954987, 402342324, 402563781, 403243982, 407713857, 410628120, 414510942, 415043064, 415582754, 416353297, 416992194, 418036946, 418098907, 418333122, 422966201, 427692811, 428805239, 428915659, 429458105, 429826295, 430158905, 431035611, 432143667, 432651814, 434504288, 435197720, 435439457, 435908709, 438346677, 439000814, 439459018, 440352806, 441714926, 444955832, 447417964, 450705730, 450981992, 452458663, 453779093, 454671097, 455835623, 458509170, 458685442, 461968435, 464583902, 467274295, 470777877, 471232212, 473446140, 473527624, 475933516, 476330504, 480436091, 480512939, 483448143, 485336357, 486928332, 489101152, 490861200, 492887748, 493593754, 496482588, 497934719, 500274322, 500274323, 501139599, 503879098, 504618425, 504793022, 506731503, 507332384, 510989228, 511909652, 512178280, 515130317, 516774424, 518936809, 520528604, 524169376, 524247826, 524285262, 524941076, 528498384, 528981179, 529377092, 530273545, 530987240, 534337176, 536699086, 543216404, 550088552, 556806219, 560246333, 560452521, 561794589, 562305014, 562616322, 566175479, 566822691, 567209475, 567305924, 572772078, 574596014, 574854855, 575139172, 577205419, 577653840, 584392646, 585968602, 588240934, 588919883, 590328670, 590853302, 591370231, 591513616, 591535307, 591720918, 592101377, 594275156, 594710465, 600493414, 600707925, 605583376, 611012874, 614950322, 618917589, 619455747, 621054700, 623379254, 625032870, 625366070, 627743654, 630073999, 631350672, 631655681, 633691185, 633837773, 634189610, 634899368, 637079498, 639290076, 640228836, 641652587, 644630301, 644979123, 645980616, 647544800, 647842765, 649017400, 649130100, 650392378, 651392717, 657445852, 658251802, 658451061, 659886594, 662644711, 663352933, 663624600, 664585754, 666960526, 669822635, 674862932, 676297199, 677396258, 678367208, 679223293, 679356189, 680555071, 680941260, 682502978, 682716808, 683409781, 684202392, 685245246, 685530609, 685665840, 687012722, 687877645, 691045219, 698508506, 703798987, 706227259, 707540100, 709071122, 710128017, 712290228, 715178829, 717237044, 718572470, 720116070, 721653017, 722331652, 722525536, 722876944, 724253238, 725294788, 730679859, 731153990, 735029683, 735313501, 736468920, 739317080, 739855408, 740189368, 743044348, 746666080, 746728798, 749235388, 755246728, 760360887, 760837033, 762525208, 764047453, 765492821, 766086593, 766903068, 767367269, 767929672, 768717238, 769304459, 773705839, 773717935, 774316690, 775027313, 775541579, 775567424, 776722354, 780457933, 782826110, 789172584, 790600255, 793686895, 794640624, 800840782, 802075945, 805167117, 813762424, 816035008, 818883451, 819911569, 820683849, 821924980, 822184386, 823183847, 823670717, 826735078, 826913904, 827179948, 831341438, 831654745, 833096473, 834561228, 837248090, 838087307, 838431964, 838452771, 839679409, 841017041, 842315587, 843852674, 844017997, 849191298, 849237505, 849625632, 851198212, 851858114, 851879714, 853433046, 853960512, 854534017, 854735836, 855616463, 861280523, 867190444, 868027328, 869073106, 873503763, 873623091, 876447128, 878314605, 880194087, 883427929, 884131096, 884155331, 885604745, 886542784, 887938797, 890369116, 890656352, 892323566, 893768694, 893828573, 894404529, 894731227, 895453254, 899259902, 899582751, 900303941, 900494183, 901006911, 901563910, 902419381, 905062205, 907522086, 908301164, 908585631, 910623833, 911392588, 912481059, 917045034, 918968512, 919600418, 921067407, 921577549, 922957506, 924538245, 928678104, 928871688, 931299623, 931639929, 931755708, 934735391, 936067582, 936959507, 938641522, 938879337, 939457237, 940848108, 941745510, 943243780, 943606595, 945392044, 945691012, 948468930, 949245097, 951558298, 952830574, 953088090, 956645980, 956893544, 957773859, 958115376, 958154528, 962242868, 962818782, 963337163, 964868304, 965209532, 966159287, 966534853, 966647217, 967283067, 967336831, 967551963, 974080583, 974857747, 975442794, 980418502, 981064751, 982983547, 984623572, 986909488, 988201772, 989720907, 990767093, 992033076, 998027711, 998726221, 1000499749, 1000534287, 1001325638, 1003450700, 1004282935, 1009863988, 1011437038, 1012690330, 1012905310, 1013221617, 1015706995, 1017891937, 1018907772, 1019672372, 1023590481, 1024419608, 1027978887, 1030828992, 1030931194, 1031089104, 1032382807, 1036628088, 1043893927, 1047486887, 1048989834, 1051229838, 1054000664, 1054531153, 1056491513, 1057129134, 1058332935, 1061780528, 1062737302, 1066343989, 1067172794, 1068756149, 1069919033, 1071916180, 1073013007];

    // Footstep normalization: lock human footsteps to crisp stone boots
    var standardStoneFootsteps = [47347013, 899259902, 1012905310];
    var allFootstepIDs = new Set([
        5003164, 9569538, 47347013, 48456862, 63716047, 94061373, 105721826, 128737154, 152364922, 155559175,
        199367820, 205749975, 214582631, 231262612, 235300745, 259496233, 289859536, 327650755, 342987174, 349292209,
        365838333, 389692789, 402342324, 416353297, 429458105, 429826295, 444955832, 464583902, 473527624, 490861200,
        501139599, 507332384, 528498384, 562616322, 566822691, 625366070, 627743654, 631350672, 634189610, 687012722,
        703798987, 707540100, 722331652, 736468920, 743044348, 767929672, 773717935, 813762424, 831341438, 849625632,
        868027328, 885604745, 887938797, 894404529, 894731227, 899259902, 931299623, 941745510, 956645980, 966159287,
        966534853, 980418502, 986909488, 1012905310, 1013221617, 1030828992, 1031089104, 1056491513, 1066343989
    ]);

    // Authentic Dodge Roll Leap (human whoosh) and Roll (human ground land impact)
    var robotLeapIDs = new Set([435908709, 455835623, 687877645]);
    var humanLeapSounds = [336364124, 878314605, 952830574];

    // Intro Logo Stingers: One-shot drum impacts that must not kill background music
    var introStingerIDs = new Set([564785281, 632704564]);

    // Dynamic Music State Mapping & Floor Tracks
    var musicStateMap = {
        3990316081: 'intro',
        "-304651215": 'intro',
        2212127529: 'drone',
        "-2082839767": 'drone',
        440608668: 'loop_a',
        440608671: 'loop_b',
        440608670: 'loop_c',
        440608665: 'loop_d',
        3032707657: 'shop',
        "-1262259639": 'shop',
        787274165: 'secret',
        3647834521: 'winchester',
        "-647132775": 'winchester',
        1021859616: 'winner',
        4257783045: 'sorceress',
        "-37184251": 'sorceress',
        3551659418: 'elevator',
        "-743307878": 'elevator',
        2615903041: 'winner',
        "-1679064255": 'winner',
        3846963375: 'winchester',
        "-448003921": 'winchester',
        3172517729: 'winchester',
        "-1122449567": 'winchester'
    };

    var floorMusicTracks = {
        'castle': {
            'drone': 1057124121,
            'intro': 106971835,
            'loop_a': 112811749,
            'loop_b': 977010434,
            'loop_c': 946487499,
            'loop_d': 197771922,
            'shop': 881012226,
            'secret': 25553415,
            'winchester': 752248867
        },
        'gungeon': {
            'drone': 527418497,
            'intro': 489490153,
            'loop_a': 161869773,
            'loop_b': 485604823,
            'loop_c': 485604823,
            'loop_d': 485604823,
            'shop': 881012226,
            'secret': 25553415,
            'winchester': 752248867
        },
        'mines': {
            'drone': 178062546,
            'intro': 488094331,
            'loop_a': 536647156,
            'loop_b': 63981744,
            'loop_c': 63981744,
            'loop_d': 63981744,
            'shop': 881012226,
            'secret': 25553415,
            'winchester': 752248867
        },
        'catacombs': {
            'drone': 322476413,
            'intro': 566333719,
            'loop_a': 264431923,
            'loop_b': 429744503,
            'loop_c': 429744503,
            'loop_d': 429744503,
            'shop': 881012226,
            'secret': 25553415,
            'winchester': 752248867
        },
        'forge': {
            'drone': 783548045,
            'intro': 450215302,
            'loop_a': 439287876,
            'loop_b': 446514096,
            'loop_c': 446514096,
            'loop_d': 446514096,
            'shop': 881012226,
            'secret': 25553415,
            'winchester': 752248867
        },
        'bullethell': {
            'drone': 716546820,
            'intro': 679442419,
            'loop_a': 130798924,
            'loop_b': 309847617,
            'loop_c': 309847617,
            'loop_d': 309847617,
            'shop': 277200923,
            'secret': 25553415,
            'winchester': 752248867
        },
        'sewer': {
            'drone': 870529634,
            'intro': 1010793650,
            'loop_a': 68620421,
            'loop_b': 375180633,
            'loop_c': 375180633,
            'loop_d': 375180633,
            'shop': 881012226,
            'secret': 25553415,
            'winchester': 752248867
        },
        'cathedral': {
            'drone': 874462913,
            'intro': 588810488,
            'loop_a': 955996696,
            'loop_b': 152596069,
            'loop_c': 152596069,
            'loop_d': 152596069,
            'shop': 881012226,
            'secret': 25553415,
            'winchester': 752248867
        },
        'office': {
            'drone': 1066165456,
            'intro': 311667205,
            'loop_a': 237422445,
            'loop_b': 454116179,
            'loop_c': 454116179,
            'loop_d': 454116179,
            'shop': 881012226,
            'secret': 25553415,
            'winchester': 752248867
        },
        'space': {
            'drone': 86901557,
            'intro': 940012354,
            'loop_a': 852555435,
            'loop_b': 280401393,
            'loop_c': 280401393,
            'loop_d': 280401393,
            'shop': 881012226,
            'secret': 25553415,
            'winchester': 752248867
        },
        'rat': {
            'drone': 772217246,
            'intro': 772217246,
            'loop_a': 23166287,
            'loop_b': 382889660,
            'loop_c': 382889660,
            'loop_d': 382889660,
            'shop': 881012226,
            'secret': 25553415,
            'winchester': 752248867
        },
        'foyer': {
            'drone': 1022225115,
            'intro': 1022225115,
            'calm': 1022225115,
            'loop_a': 1022225115,
            'loop_b': 1022225115,
            'elevator': 340427275,
            'shop': 881012226,
            'sorceress': 366067516,
            'win_state': 994163000,
            'winner': 994163000
        }
    };

    var trackToFloorMap = {};
    (function initFloorLookup() {
        for (var f in floorMusicTracks) {
            if (floorMusicTracks.hasOwnProperty(f)) {
                var tracks = floorMusicTracks[f];
                for (var st in tracks) {
                    if (tracks.hasOwnProperty(st)) {
                        trackToFloorMap[tracks[st]] = f;
                    }
                }
            }
        }
    })();

    var currentFloor = 'castle';
    var currentMusicState = 'drone';
    var currentMusicGain = null;
    var MUSIC_CROSSFADE_DURATION = 0.6; // 600ms smooth crossfade between calm and combat


    var AudioContextClass = window.AudioContext || window.webkitAudioContext;
    var audioCtx = null;
    var lowPassFilter = null;
    var masterGain = null;
    var sfxGain = null;
    var musicGain = null;
    var uiGain = null;

    var sfxCache = new Map(); // soundID -> AudioBuffer
    var sfxLoading = new Map(); // soundID -> Promise<AudioBuffer>
    var activeLoops = new Map(); // soundID -> { source, gainNode, soundID }

    // Combat Performance: Voice limiting & debouncing
    var MAX_SFX_VOICES = 28;
    var activeSFXVoices = [];
    var lastPlayTime = new Map(); // soundID -> performance.now()

    var currentMusicAudio = null;
    var currentMusicID = null;
    var pendingMusic = null;
    var devolverImpactTimer = null;

    // Music leak prevention: every music <audio> ever created is tracked so
    // old tracks can ALWAYS be killed (stops layered music / music on death).
    var musicGeneration = 0;
    var musicElements = []; // { audio, gain, gen, killed }
    var hasInteracted = false;
    var isMuffled = false;

    var masterVolume = 1.0;
    // Music volume attenuation: the game feeds its own music setting through
    // setMusicVolume(), so scale it here to keep everything quieter.
    var MUSIC_VOLUME_SCALE = 0.7;
    // Extra cut for the Gungeon floor tracks (they mix hot).
    var floorMusicVolumeMultipliers = { 'gungeon': 0.8 };
    var musicVolume = 0.8 * MUSIC_VOLUME_SCALE;
    var sfxVolume = 0.8;

    // Manifest Mapping
    var manifestLoaded = false;
    var soundToEvent = new Map();
    var loopSounds = new Set();

    // SFX PAK Engine (IndexedDB / IDBFS storage)
    var pakLoaded = false;
    var pakIndex = new Map(); // soundID -> { offset, length }
    var pakBuffer = null;

    function initAudioGraph() {
        if (audioCtx) return audioCtx;
        if (!AudioContextClass) return null;

        audioCtx = new AudioContextClass({ latencyHint: 'interactive' });

        lowPassFilter = audioCtx.createBiquadFilter();
        lowPassFilter.type = 'lowpass';
        lowPassFilter.frequency.value = isMuffled ? 450 : 22050;
        lowPassFilter.Q.value = isMuffled ? 1.8 : 1.0;

        masterGain = audioCtx.createGain();
        masterGain.gain.value = masterVolume;

        sfxGain = audioCtx.createGain();
        sfxGain.gain.value = sfxVolume;

        musicGain = audioCtx.createGain();
        musicGain.gain.value = musicVolume;

        uiGain = audioCtx.createGain();
        uiGain.gain.value = sfxVolume;

        // Music & gameplay SFX pass through low-pass filter (muffled when paused/in settings)
        sfxGain.connect(lowPassFilter);
        musicGain.connect(lowPassFilter);
        lowPassFilter.connect(masterGain);

        // UI audio connects DIRECTLY to masterGain, completely bypassing low-pass filter!
        uiGain.connect(masterGain);
        masterGain.connect(audioCtx.destination);

        return audioCtx;
    }

    function unlockAudio() {
        hasInteracted = true;

        var ctx = initAudioGraph();
        if (ctx && ctx.state === 'suspended') {
            ctx.resume().catch(function() {});
        }

        if (pendingMusic && pendingMusic.audio) {
            var pm = pendingMusic;
            pendingMusic = null;
            pm.audio.play().then(function() {
                currentMusicAudio = pm.audio;
            }).catch(function(err) {
                pendingMusic = pm;
            });
        } else if (currentMusicAudio && currentMusicAudio.paused) {
            currentMusicAudio.play().catch(function() {});
        }
    }

    ['click', 'keydown', 'mousedown', 'pointerdown', 'touchstart'].forEach(function(evt) {
        window.addEventListener(evt, unlockAudio, { passive: true });
    });

    function killMusicEntry(entry) {
        if (!entry || entry.killed) return;
        entry.killed = true;
        try { entry.audio.pause(); } catch(e) {}
        try { entry.audio.currentTime = 0; } catch(e) {}
        try { entry.audio.removeAttribute('src'); } catch(e) {}
        if (entry.gain) {
            try { entry.gain.disconnect(); } catch(e) {}
        }
    }

    function loadManifest() {
        var manifestUrl = 'StreamingAssets/Audio/WebGL/audio_manifest.txt';
        fetch(manifestUrl)
            .then(function(res) {
                if (!res.ok) throw new Error("HTTP " + res.status);
                return res.text();
            })
            .then(function(text) {
                var lines = text.split(/\r?\n/);
                for (var i = 0; i < lines.length; i++) {
                    var line = lines[i].trim();
                    if (!line) continue;
                    var parts = line.split('\t');
                    var fullEvent = parts[0];
                    var idsStr = parts[1] || '';
                    var isLoop = /_loop/i.test(fullEvent);
                    var ids = idsStr.split(',').map(function(s) { return Number(s.trim()); });
                    for (var j = 0; j < ids.length; j++) {
                        var id = ids[j];
                        if (id && !isNaN(id)) {
                            soundToEvent.set(id, fullEvent);
                            if (isLoop) loopSounds.add(id);
                        }
                    }
                }
                manifestLoaded = true;
                console.log("[WebAudioBridge] Audio manifest loaded: " + soundToEvent.size + " sounds, " + loopSounds.size + " loops.");
            })
            .catch(function(err) {
                console.warn("[WebAudioBridge] Could not load audio_manifest.txt:", err);
            });
    }

    function loadSFXPak() {
        var dbName = 'GungeonAudioDB';
        var storeName = 'AudioPaks';
        var keyName = 'sfx.pak';
        var pakUrl = 'StreamingAssets/Audio/WebGL/sfx.pak';
        var dbVersion = 1;

        function parsePak(buf) {
            try {
                var view = new DataView(buf);
                var magic = String.fromCharCode(view.getUint8(0), view.getUint8(1), view.getUint8(2), view.getUint8(3));
                if (magic !== 'GPAK') {
                    console.warn("[WebAudioBridge] sfx.pak header mismatch: " + magic);
                    return;
                }
                var version = view.getUint32(4, true);
                var count = view.getUint32(8, true);
                var pos = 12;
                for (var i = 0; i < count; i++) {
                    var sid = view.getUint32(pos, true);
                    var off = view.getUint32(pos + 4, true);
                    var sz = view.getUint32(pos + 8, true);
                    pakIndex.set(sid, { offset: off, length: sz });
                    pos += 12;
                }
                pakBuffer = buf;
                pakLoaded = true;
                console.log("[WebAudioBridge] sfx.pak active! " + pakIndex.size + " SFX ready for instant zero-latency playback.");

                // Pre-decode core combat sounds from local memory
                predecodeCoreFromPak();
            } catch(e) {
                console.warn("[WebAudioBridge] Error parsing sfx.pak:", e);
            }
        }

        function openIDB(callback) {
            if (!window.indexedDB) { callback(null); return; }
            try {
                var checkReq = indexedDB.open(dbName);
                checkReq.onsuccess = function(e) {
                    var db = e.target.result;
                    if (!db.objectStoreNames.contains(storeName)) {
                        var nextVer = (db.version || 1) + 1;
                        db.close();
                        var upgradeReq = indexedDB.open(dbName, nextVer);
                        upgradeReq.onupgradeneeded = function(ue) {
                            var udb = ue.target.result;
                            if (!udb.objectStoreNames.contains(storeName)) {
                                udb.createObjectStore(storeName);
                            }
                        };
                        upgradeReq.onsuccess = function(ue) {
                            callback(ue.target.result);
                        };
                        upgradeReq.onerror = function() {
                            callback(null);
                        };
                    } else {
                        callback(db);
                    }
                };
                checkReq.onerror = function() {
                    callback(null);
                };
            } catch(err) {
                callback(null);
            }
        }

        function fetchAndSave(db) {
            console.log("[WebAudioBridge] Streaming sfx.pak into IndexedDB (38.5MB)...");
            var pakSource = window.etgResolveSplitFile
                ? window.etgResolveSplitFile(pakUrl, 0, 1, "application/octet-stream")
                : Promise.resolve(pakUrl);
            pakSource
                .then(function(url) {
                    return fetch(url);
                })
                .then(function(res) {
                    if (!res.ok) throw new Error("HTTP " + res.status);
                    return res.arrayBuffer();
                })
                .then(function(buf) {
                    if (db) {
                        try {
                            var tx = db.transaction([storeName], 'readwrite');
                            var store = tx.objectStore(storeName);
                            store.put(buf, keyName);
                            console.log("[WebAudioBridge] sfx.pak persistently saved to IndexedDB.");
                        } catch(e) {
                            console.warn("[WebAudioBridge] Failed to write sfx.pak to IndexedDB:", e);
                        }
                    }
                    parsePak(buf);
                })
                .catch(function(err) {
                    console.warn("[WebAudioBridge] Failed to fetch sfx.pak:", err);
                });
        }

        openIDB(function(db) {
            if (!db) {
                fetchAndSave(null);
                return;
            }
            try {
                var tx = db.transaction([storeName], 'readonly');
                var store = tx.objectStore(storeName);
                var getReq = store.get(keyName);
                getReq.onsuccess = function(e) {
                    var cachedBuf = e.target.result;
                    if (cachedBuf && cachedBuf.byteLength > 1000) {
                        console.log("[WebAudioBridge] Loaded sfx.pak from IndexedDB cache (" + (cachedBuf.byteLength / 1048576).toFixed(1) + " MB).");
                        parsePak(cachedBuf);
                    } else {
                        fetchAndSave(db);
                    }
                };
                getReq.onerror = function() {
                    fetchAndSave(db);
                };
            } catch(e) {
                fetchAndSave(db);
            }
        });
    }

    function predecodeCoreFromPak() {
        var ctx = initAudioGraph();
        if (!ctx || !pakBuffer) return;

        var queue = coreSFXIDs.slice();
        var chunkSize = 20;

        function processChunk() {
            if (queue.length === 0) {
                console.log("[WebAudioBridge] Fast cache ready: " + sfxCache.size + " sounds.");
                return;
            }
            var batch = queue.splice(0, chunkSize);
            batch.forEach(function(sid) {
                if (sfxCache.has(sid)) return;
                var entry = pakIndex.get(sid);
                if (!entry) return;
                var slice = pakBuffer.slice(entry.offset, entry.offset + entry.length);
                ctx.decodeAudioData(slice).then(function(buffer) {
                    sfxCache.set(sid, buffer);
                }).catch(function() {});
            });
            setTimeout(processChunk, 16);
        }

        processChunk();
    }

    // Wwise Category & Bus Volume Mixing: Authentic attenuation curves
    function getSoundVolumeMultiplier(sid) {
        var evt = soundToEvent.get(sid) || '';

        // Enemy Footsteps & Shell/Metal clicks: Wwise attenuation (-14 dB ~ 0.20)
        if (evt.indexOf('Play_FS_ENM') !== -1 || 
            evt.indexOf('Bullet_step') !== -1 || 
            evt.indexOf('metalBullet_step') !== -1 || 
            evt.indexOf('plasticBullet_step') !== -1 ||
            sid === 231262612 || sid === 956645980 || sid === 128737154) {
            return 0.20;
        }

        // Enemy idle & ambient grunts: Wwise attenuation (-9 dB ~ 0.35)
        if (evt.indexOf('Play_ENM_') !== -1 && (evt.indexOf('_idle') !== -1 || evt.indexOf('_groan') !== -1)) {
            return 0.35;
        }

        // Player Footsteps: Wwise mix (-8 dB ~ 0.40)
        if (allFootstepIDs.has(sid) || evt.indexOf('Play_FS') !== -1) {
            return 0.40;
        }

        // Shell impact / casing drops: -10 dB ~ 0.30
        if (evt.indexOf('shell_impact') !== -1) {
            return 0.30;
        }

        return 1.0;
    }

    var WebAudioBridge = {
        musicIDs: musicIDs,
        soundToEvent: soundToEvent,
        
        isMusicID: function(soundID) {
            var sid = (Number(soundID) >>> 0);
            return musicIDs.has(sid) || !!musicStateMap[sid] || !!musicStateMap[Number(soundID)];
        },

        isLoopID: function(soundID) {
            var sid = (Number(soundID) >>> 0);
            return loopSounds.has(sid);
        },

        setMasterVolume: function(vol) {
            masterVolume = Math.max(0, Math.min(1, vol));
            if (masterGain && audioCtx) {
                masterGain.gain.setTargetAtTime(masterVolume, audioCtx.currentTime, 0.02);
            }
        },

        setSFXVolume: function(vol) {
            sfxVolume = Math.max(0, Math.min(1, vol));
            if (sfxGain && audioCtx) {
                sfxGain.gain.setTargetAtTime(sfxVolume, audioCtx.currentTime, 0.02);
            }
            if (uiGain && audioCtx) {
                uiGain.gain.setTargetAtTime(sfxVolume, audioCtx.currentTime, 0.02);
            }
        },

        setMusicVolume: function(vol) {
            musicVolume = Math.max(0, Math.min(1, vol)) * MUSIC_VOLUME_SCALE;
            if (musicGain && audioCtx) {
                musicGain.gain.setTargetAtTime(musicVolume, audioCtx.currentTime, 0.02);
            }
            if (currentMusicAudio) {
                currentMusicAudio.volume = musicVolume;
            }
        },

        setMuffled: function(muffle) {
            isMuffled = !!muffle;
            var ctx = initAudioGraph();
            if (!ctx || !lowPassFilter) return;
            var targetFreq = isMuffled ? 450 : 22050;
            var targetQ = isMuffled ? 1.8 : 1.0;
            lowPassFilter.frequency.setTargetAtTime(targetFreq, ctx.currentTime, 0.08);
            lowPassFilter.Q.setTargetAtTime(targetQ, ctx.currentTime, 0.08);
            console.log("[WebAudioBridge] Audio Low-Pass Filter: " + (isMuffled ? "MUFFLED (450Hz, Q=1.8)" : "CLEAR (22050Hz, Q=1.0)"));
        },

        isMuffled: function() {
            return isMuffled;
        },

                playMusic: function(soundID, vol, loop) {
            var sid = (Number(soundID) >>> 0);
            if (introStingerIDs.has(sid)) {
                this.playSFX(sid, (vol !== undefined ? vol : 1.0) * 0.75, false);
                return;
            }

            this.playMusicInternal(sid, vol, loop);
        },

        playMusicInternal: function(soundID, vol, loop) {
            var sid = (Number(soundID) >>> 0);

            // Route dynamic music state events to current floor's track
            if (musicStateMap[sid]) {
                var state = musicStateMap[sid];
                currentMusicState = state;
                var floorTracks = floorMusicTracks[currentFloor] || floorMusicTracks['castle'];
                var targetID = floorTracks[state] || floorTracks['drone'] || sid;
                console.log("[WebAudioBridge] Music state '" + state + "' on floor '" + currentFloor + "' -> track " + targetID);
                sid = (Number(targetID) >>> 0);
            } else if (trackToFloorMap[sid]) {
                currentFloor = trackToFloorMap[sid];
                console.log("[WebAudioBridge] Detected floor: " + currentFloor + " from track " + sid);
            }

            // If already playing this track, keep playing seamlessly
            if (currentMusicID === sid && currentMusicAudio && !currentMusicAudio.paused) {
                return;
            }

            var ctx = initAudioGraph();
            var targetVol = (vol !== undefined ? vol : 1.0);

            // Per-floor music attenuation (Gungeon tracks mix loud)
            var trackFloor = trackToFloorMap[sid] || currentFloor;
            var floorMult = floorMusicVolumeMultipliers[trackFloor] || 1.0;
            targetVol = targetVol * floorMult;

            var path = 'StreamingAssets/Audio/WebGL/' + sid + '.ogg';
            var newAudio = new Audio(path);
            newAudio.loop = (loop !== undefined ? !!loop : true);



            var newGain = null;
            if (ctx) {
                try {
                    var source = ctx.createMediaElementSource(newAudio);
                    newGain = ctx.createGain();
                    source.connect(newGain);
                    newGain.connect(musicGain);
                } catch(e) {
                    console.warn("[WebAudioBridge] Failed to create MediaElementSource:", e);
                }
            }

            var gen = ++musicGeneration;

            var oldAudio = currentMusicAudio;
            var oldGain = currentMusicGain;

            // Register this element so it can NEVER leak. Old tracks must always
            // be killed, even if a fade-out timer or 'playing' event gets lost -
            // otherwise stale loops layer under the new track (shop vs combat bug).
            var newEntry = { audio: newAudio, gain: newGain, gen: gen, killed: false };
            musicElements.push(newEntry);

            currentMusicID = sid;
            currentMusicAudio = newAudio;
            currentMusicGain = newGain;

            // Hard-kill every music element except the newest. The immediate
            // predecessor gets a short fade-out below; anything older dies NOW.
            for (var i = 0; i < musicElements.length - 1; i++) {
                var entry = musicElements[i];
                if (entry.audio === oldAudio) continue; // faded out below
                killMusicEntry(entry);
            }

            // Intro Beat tracks (762150046, 982444809): Instant start at full volume, stop old track immediately
            if (sid === 762150046 || sid === 982444809) {
                if (oldAudio) {
                    killMusicEntry({ audio: oldAudio, gain: oldGain, killed: false });
                    oldAudio = null;
                    oldGain = null;
                }
            }

            var hasOldMusic = !!(oldAudio && !oldAudio.paused && oldAudio.currentTime > 0.05);

            if (!hasOldMusic) {
                // Immediate start at full target volume — zero latency, no silence delay
                if (newGain && ctx) {
                    newGain.gain.setValueAtTime(targetVol, ctx.currentTime);
                }
                newAudio.play().then(function() {
                    pendingMusic = null;
                }).catch(function(err) {
                    pendingMusic = { audio: newAudio, soundID: sid, vol: vol, loop: loop };
                });
                return;
            }

            // Snappy linear crossfade (0.20s) between active tracks
            if (newGain && ctx) {
                newGain.gain.setValueAtTime(0.001, ctx.currentTime);
            }

            var oldEntry = { audio: oldAudio, gain: oldGain, gen: gen, killed: false };
            var crossfadeTriggered = false;
            function performCrossfade() {
                if (crossfadeTriggered) return;
                crossfadeTriggered = true;

                var crossfadeDuration = 0.20;
                if (ctx) {
                    var now = ctx.currentTime;
                    if (newGain) {
                        newGain.gain.setValueAtTime(Math.max(0.001, newGain.gain.value), now);
                        newGain.gain.linearRampToValueAtTime(targetVol, now + crossfadeDuration);
                    }
                    if (oldGain && oldAudio && !oldAudio.paused) {
                        oldGain.gain.setValueAtTime(oldGain.gain.value, now);
                        oldGain.gain.linearRampToValueAtTime(0.0001, now + crossfadeDuration);
                    }
                }
            }

            // Guaranteed cleanup: the old track is ALWAYS stopped ~350ms after a
            // switch, even if the new element never fires 'playing' (autoplay
            // block, stalled load). Generation guard: only the newest switch is
            // responsible for fading out its own predecessor.
            setTimeout(function() {
                if (musicGeneration === gen) {
                    killMusicEntry(oldEntry);
                }
            }, 350);

            newAudio.addEventListener('playing', performCrossfade, { once: true });

            newAudio.play().then(function() {
                pendingMusic = null;
            }).catch(function(err) {
                pendingMusic = { audio: newAudio, soundID: sid, vol: vol, loop: loop };
            });
        },

        stopMusic: function() {
            if (devolverImpactTimer) { clearTimeout(devolverImpactTimer); devolverImpactTimer = null; }
            // Kill EVERY music element ever created - not just the current one -
            // so leaked/stale tracks (e.g. combat loops under the death screen)
            // are always silenced.
            for (var i = 0; i < musicElements.length; i++) {
                killMusicEntry(musicElements[i]);
            }
            musicElements.length = 0;
            musicGeneration++;
            currentMusicAudio = null;
            currentMusicGain = null;
            pendingMusic = null;
            currentMusicID = null;
        },

        playSFX: function(soundID, vol, isLoop) {
            var sid = (Number(soundID) >>> 0);
            var ctx = initAudioGraph();
            if (!ctx) return;

            if (!hasInteracted) {
                return;
            }

            // Muffle trigger on pause & unpause
            if (sid === 500274322) { // Play_UI_menu_pause_01
                this.setMuffled(true);
            } else if (sid === 500274323 || sid === 676297199) { // Play_UI_menu_unpause_01 or back
                this.setMuffled(false);
            }

            // Death: the game posts Stop_SND_All on death, which the C# bridge
            // treats as a no-op for music. Kill all music when the gameover
            // screen starts instead (Play_UI_gameover_start_01).
            if (sid === 1037216309) {
                this.stopMusic();
            }

            // Footstep handling: Suppress during menus/cutscenes & normalize during gameplay
            var evtName = soundToEvent.get(sid) || '';
            var isFootstep = allFootstepIDs.has(sid) || evtName.indexOf('Play_FS') !== -1 || evtName.indexOf('_step_') !== -1;
            if (isFootstep) {
                // Never play footstep sounds during the main menu or intro cutscenes
                if (currentMusicID === 606292768 || currentMusicID === 570060726 || currentMusicID === 982444809 || currentMusicID === 762150046) {
                    return;
                }
                var isEnemyStep = evtName.indexOf('Play_FS_ENM') !== -1 || 
                                  evtName.indexOf('Bullet_step') !== -1 || 
                                  evtName.indexOf('metalBullet_step') !== -1 || 
                                  evtName.indexOf('plasticBullet_step') !== -1 ||
                                  sid === 231262612 || sid === 956645980 || sid === 128737154;
                if (!isEnemyStep) {
                    sid = standardStoneFootsteps[Math.floor(Math.random() * standardStoneFootsteps.length)];
                }
            }
            // Normalize Dodge Roll Leap: Human leap whoosh instead of robot thruster/servo
            else if (robotLeapIDs.has(sid)) {
                sid = humanLeapSounds[Math.floor(Math.random() * humanLeapSounds.length)];
            }


            var shouldLoop = isLoop || this.isLoopID(sid);

            // Combat Optimization 1: Debounce duplicate identical sound requests within 20ms
            var now = performance.now();
            var prevPlay = lastPlayTime.get(sid);
            if (!shouldLoop && prevPlay && (now - prevPlay < 20)) {
                return;
            }
            lastPlayTime.set(sid, now);

            function dispatchBuffer(buffer) {
                if (!buffer) return;
                try {
                    var source = ctx.createBufferSource();
                    source.buffer = buffer;
                    source.loop = shouldLoop;

                    var individualGain = ctx.createGain();
                    var catMult = getSoundVolumeMultiplier(sid);
                    var v = (vol !== undefined ? vol : 1.0) * catMult;
                    individualGain.gain.value = Math.max(0, Math.min(1, v));

                    var isUI = evtName.indexOf('Play_UI') !== -1 || evtName.indexOf('menu_') !== -1 ||
                               sid === 585968602 || sid === 649130100 || sid === 676297199 || sid === 873623091 || sid === 500274322 || sid === 500274323;

                    source.connect(individualGain);
                    individualGain.connect((isUI && uiGain) ? uiGain : sfxGain);

                    if (shouldLoop) {
                        if (activeLoops.has(sid)) {
                            var old = activeLoops.get(sid);
                            try { old.source.stop(); } catch(e) {}
                        }
                        activeLoops.set(sid, { source: source, gainNode: individualGain, soundID: sid });
                    } else {
                        // Combat Optimization 2: Polyphony voice limiting (max 28 simultaneous voices)
                        if (activeSFXVoices.length >= MAX_SFX_VOICES) {
                            var oldestVoice = activeSFXVoices.shift();
                            try {
                                oldestVoice.stop();
                                oldestVoice.disconnect();
                            } catch(e) {}
                        }
                        activeSFXVoices.push(source);
                        source.onended = function() {
                            var idx = activeSFXVoices.indexOf(source);
                            if (idx !== -1) activeSFXVoices.splice(idx, 1);
                        };
                    }

                    source.start(0);
                } catch(e) {
                    console.warn("[WebAudioBridge] Failed to play SFX " + sid, e);
                }
            }

            // 1. Instant path: already decoded in RAM cache (0.000ms latency)
            if (sfxCache.has(sid)) {
                dispatchBuffer(sfxCache.get(sid));
                return;
            }

            // 2. Currently decoding
            if (sfxLoading.has(sid)) {
                sfxLoading.get(sid).then(function(buffer) {
                    if (buffer && hasInteracted && ctx.state === 'running') {
                        dispatchBuffer(buffer);
                    }
                });
                return;
            }

            // 3. Fast path: Slice directly from local sfx.pak buffer (Zero network latency)
            if (pakLoaded && pakIndex.has(sid)) {
                var entry = pakIndex.get(sid);
                var slice = pakBuffer.slice(entry.offset, entry.offset + entry.length);
                var decodePromise = ctx.decodeAudioData(slice)
                    .then(function(decodedBuffer) {
                        // Combat Optimization 3: Cache up to 1,000 decoded sounds without evictions
                        if (sfxCache.size > 1000) {
                            var oldest = sfxCache.keys().next().value;
                            sfxCache.delete(oldest);
                        }
                        sfxCache.set(sid, decodedBuffer);
                        sfxLoading.delete(sid);
                        if (hasInteracted && ctx.state === 'running') {
                            dispatchBuffer(decodedBuffer);
                        }
                        return decodedBuffer;
                    })
                    .catch(function(err) {
                        sfxLoading.delete(sid);
                        console.warn("[WebAudioBridge] pak decode error for " + sid, err);
                    });

                sfxLoading.set(sid, decodePromise);
                return;
            }

            // 4. Fallback HTTP fetch
            var path = 'StreamingAssets/Audio/WebGL/' + sid + '.ogg';
            var p = fetch(path)
                .then(function(res) {
                    if (!res.ok) throw new Error("HTTP " + res.status);
                    return res.arrayBuffer();
                })
                .then(function(buf) {
                    return ctx.decodeAudioData(buf);
                })
                .then(function(decodedBuffer) {
                    if (sfxCache.size > 1000) {
                        var oldest = sfxCache.keys().next().value;
                        sfxCache.delete(oldest);
                    }
                    sfxCache.set(sid, decodedBuffer);
                    sfxLoading.delete(sid);
                    if (hasInteracted && ctx.state === 'running') {
                        dispatchBuffer(decodedBuffer);
                    }
                    return decodedBuffer;
                })
                .catch(function(err) {
                    sfxLoading.delete(sid);
                });

            sfxLoading.set(sid, p);
        },

        stopSound: function(soundID) {
            var sid = Number(soundID);
            if (activeLoops.has(sid)) {
                var loop = activeLoops.get(sid);
                try {
                    loop.source.stop();
                } catch(e) {}
                activeLoops.delete(sid);
            }
        },

        stopAll: function() {
            activeLoops.forEach(function(loop) {
                try {
                    loop.source.stop();
                } catch(e) {}
            });
            activeLoops.clear();

            activeSFXVoices.forEach(function(voice) {
                try {
                    voice.stop();
                    voice.disconnect();
                } catch(e) {}
            });
            activeSFXVoices.length = 0;

            this.stopMusic();
        },

        playSound: function(soundID, volume, isLooping, isMusic) {
            var sid = (Number(soundID) >>> 0);
            var vol = (volume !== undefined ? volume : 1.0);
            var loop = !!isLooping;

            // Devolver logo end impact & legend music (Play_MUS_Intro_Beat_01 - 762150046):
            // The 3rd intro impact ("BUM") must play ONLY when the Devolver logo hides/fades to black.
            // Exactly ONE instance is started (as music), completely eliminating the duplicate impact glitch.
            if (sid === 762150046) {
                if (devolverImpactTimer) {
                    clearTimeout(devolverImpactTimer);
                    devolverImpactTimer = null;
                }
                // Unity emits this event at the start of the Devolver sequence. Start the
                // asset immediately; its embedded riser/impact timing is what syncs the
                // final boom to the logo fade. Do not add a wall-clock delay here.
                WebAudioBridge.playMusic(762150046, vol, true);
                return;
            }

            // Skip Intro Beat (Play_MUS_Intro_Beat_02 - 982444809):
            // If the player skipped the intro logos, immediately cancel any pending Devolver impact
            // and start Intro Beat 02 with zero delay.
            if (sid === 982444809) {
                if (devolverImpactTimer) {
                    clearTimeout(devolverImpactTimer);
                    devolverImpactTimer = null;
                }
                this.playMusic(sid, vol, true);
                return;
            }

            if (introStingerIDs.has(sid)) {
                this.playSFX(sid, vol * 0.75, false);
                return;
            }

            if (isMusic || this.isMusicID(sid)) {
                this.playMusic(sid, vol, loop);
            } else {
                this.playSFX(sid, vol, loop);
            }
        },

        handleAudioRequest: function(url) {
            var match = url.match(/(?:Audio\/WebGL\/)(\d+)\.ogg/i);
            if (!match) return;
            var sid = Number(match[1]);
            if (isNaN(sid)) return;

            if (this.isMusicID(sid)) {
                this.playMusic(sid, 1.0, true);
            }
        }
    };

    window.WebAudioBridge = WebAudioBridge;

    loadManifest();
    loadSFXPak();

    window.addEventListener('keydown', function(e) {
        if (e.key === 'Escape') {
            if (isMuffled) {
                WebAudioBridge.setMuffled(false);
            }
        }
    });

    console.log("[WebAudioBridge] Audio ready.");
})();
