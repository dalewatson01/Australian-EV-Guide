import { EV, AccommodationSuggestion } from "./types";

// @ts-ignore
import RAW_CSV from "./ev_catalog.csv?raw";

const RAW_CSV_DATA = RAW_CSV;
/* MG,MG4,Excite 64,,7 Years / Unlimited,7 Years / Unlimited,7 Years (Renewable),MG4 EV Owners Australia,37990,40990,450,64,28 min,Hatch,150,RWD,10.25in,No,No,Yes,No,363,Yes,Yes,,5,Manual,https://mgmotor.com.au,https://mgmotor.com.au,Excellent balance of driving range and sharp pricing; superb rear-drive electric motor response.,Firm baseline ride properties on broken urban surfaces; infotainment software startup delay.,Available / Forecast,500kg,https://mgmotor.com.au?ref=evcompare_au,2.5%,carsales.com.au,https://mgmotor.com.au/test-drive,https://mgmotor.com.au/finance,Budget Direct EV,Chargefox / Evie,8,8.5,7,7.5,7.5,28 May 2026
MG,MG4,Essence 64,,7 Years / Unlimited,7 Years / Unlimited,7 Years (Renewable),MG4 EV Owners Australia,39990,42990,435,64,28 min,Hatch,150,RWD,10.25in,No,Yes,Yes,No,350,Yes,Yes,Heated Only,5,Power,https://mgmotor.com.au,https://mgmotor.com.au,Outstanding rear-wheel drive platform dynamic agility; competitive fleet tier pricing; sharp geometric design styling cues.,Annoying active lane centering nudges; burying basic climate functions deep inside sub-menus; brittle lower-tier plastics.,Available / Forecast,500kg,https://mgmotor.com.au?ref=evcompare_au,2.5%,carsales.com.au,https://mgmotor.com.au/test-drive,https://mgmotor.com.au/finance,Budget Direct EV,Chargefox / Evie,7.5,8.5,7,7.5,7,28 May 2026
MG,MG4,Essence 77,,7 Years / Unlimited,7 Years / Unlimited,7 Years (Renewable),MG4 EV Owners Australia,47990,50990,530,77,38 min,Hatch,180,RWD,10.25in,No,Yes,Yes,No,350,Yes,Yes,Heated Only,5,Power,https://mgmotor.com.au,https://mgmotor.com.au,Long highway driving range; effortless highway overtaking acceleration; high equipment specs.,Heavier steering feel from large battery footprint; small rear styling wing can capture rain grime.,Available / Forecast,500kg,https://mgmotor.com.au?ref=evcompare_au,2.5%,carsales.com.au,https://mgmotor.com.au/test-drive,https://mgmotor.com.au/finance,Budget Direct EV,Chargefox / Evie,8.5,9,8,8,8.5,28 May 2026
MG,MG4,Xpower AWD,,7 Years / Unlimited,7 Years / Unlimited,7 Years (Renewable),MG4 EV Owners Australia,55990,59990,385,64,28 min,Hatch,320,AWD,10.25in,No,Yes,Yes,No,363,Yes,Yes,Heated Only,5,Power,https://mgmotor.com.au,https://mgmotor.com.au,Ferocious dual-motor supercar-level acceleration; sports brake orange calipers; exceptional point-to-point grip.,Suspension feel can bounce over undulating B-roads; high energy consumption under heavy throttle loads.,Available / Forecast,500kg,https://mgmotor.com.au?ref=evcompare_au,2.5%,carsales.com.au,https://mgmotor.com.au/test-drive,https://mgmotor.com.au/finance,Budget Direct EV,Chargefox / Evie,8,7,7.5,7.5,8,28 May 2026
Geely,EX5,Inspire,,"7 Years / 150,000 km","8 Years / 160,000 km",7 Years (Renewable),Geely EV Australia,44990,47990,440,60.2,30 min,SUV,137,FWD,15.4in,Yes,Yes,Yes,No,461,Yes,Yes,Heated & Cooled,5,Power,https://www.geely.com.au,https://geely.com.au,Impossibly smooth luxury-style ride isolation; fantastic assembly build tolerances; high-definition display response.,Proprietary software layout demands an operational learning curve; electric steering assist feels devoid of real road textures.,Available / Forecast,1000kg,https://www.geely.com.au?ref=evcompare_au,3.0%,carsguide.com.au,https://www.geely.com.au/buy/test-drive,https://www.geely.com.au/buy/finance,Budget Direct EV,Chargefox,8,8,7.5,7.5,8.5,28 May 2026
Geely,EX2,Standard,,"7 Years / 150,000 km","8 Years / 160,000 km",7 Years (Renewable),Geely EV Australia,29990,32990,300,38,30 min,Hatch,127,FWD,10.2in,No,No,Yes,No,280,Yes,Yes,,5,Manual,https://www.geely.com.au,https://geely.com.au,Highly compelling prospective price floor; excellent compact urban parking visibility; nimble low-speed direction switches.,Lacks highway tracking stability in heavy crosswinds; shallow luggage trunk dimensions; basic maximum fast-charging rate limits long trips.,Available / Forecast,,https://www.geely.com.au?ref=evcompare_au,2.5%,carsguide.com.au,https://www.geely.com.au/buy/test-drive,https://www.geely.com.au/buy/finance,Budget Direct EV,Chargefox,6.5,8.5,6,6,6.5,28 May 2026
GAC Aion,UT,Premium,,"7 Years / 160,000 km","8 Years / 160,000 km",7 Years (Renewable),Aion EV Owners Australia,29990,32990,430,48,30 min,Hatch,133,FWD,14.6in,No,Yes,No,No,320,Yes,Yes,,5,Manual,https://www.gacgroup.com/en-au/,https://gacaion.com.au,Astounding second-row legroom relative to footprint; competitive 60kWh standard energy reserve; clean interior aesthetic style.,Entirely unestablished brand badge locally; firm rear damper bounce over sharp speed bumps; heavily reliant on touch interaction panels.,Available / Forecast,,https://www.gacgroup.com/en-au/?ref=evcompare_au,2.5%,carsales.com.au,https://www.gacgroup.com/en-au/test-drive,https://www.gacgroup.com/en-au/finance,Budget Direct EV,Chargefox,7,8.5,7,6.5,7,28 May 2026
GAC Aion,UT,Luxury,,"7 Years / 160,000 km","8 Years / 160,000 km",7 Years (Renewable),Aion EV Owners Australia,34990,37990,430,60,30 min,Hatch,133,FWD,14.6in,Yes,Yes,Yes,No,320,Yes,Yes,Heated Only,5,Power,https://www.gacgroup.com/en-au/,https://gacaion.com.au,Astounding second-row legroom relative to footprint; competitive 60kWh standard energy reserve; clean interior aesthetic style.,Entirely unestablished brand bounce over sharp speed bumps; heavily reliant on touch interaction panels.,Available / Forecast,,https://www.gacgroup.com/en-au/?ref=evcompare_au,2.5%,carsales.com.au,https://www.gacgroup.com/en-au/test-drive,https://www.gacgroup.com/en-au/finance,Budget Direct EV,Chargefox,7,8.5,7,6.5,7,28 May 2026
GAC Aion,V,Premium,,"7 Years / 160,000 km","8 Years / 160,000 km",7 Years (Renewable),Aion EV Owners Australia,46990,49990,420,62,32 min,SUV,148,FWD,14.6in,Yes,Yes,Yes,No,480,Yes,Yes,Heated Only,5,Power,https://www.gacgroup.com/en-au/,https://gacaion.com.au,Unique airy crossover height; excellent forward road view angles; highly practical boxy cargo loading profile.,Vague steering connection on highway straight-aheads; noticeable aerodynamic wind buffet noise generated from prominent side mirrors.,Available / Forecast,1200kg,https://www.gacgroup.com/en-au/?ref=evcompare_au,3.0%,carsales.com.au,https://www.gacgroup.com/en-au/test-drive,https://www.gacgroup.com/en-au/finance,Budget Direct EV,Chargefox,7.5,8.5,8,8,7.5,28 May 2026
GAC Aion,V,Luxury,,"7 Years / 160,000 km","8 Years / 160,000 km",7 Years (Renewable),Aion EV Owners Australia,52990,55990,520,75,32 min,SUV,144,FWD,14.6in,Yes,Yes,Yes,No,480,Yes,Yes,Heated & Cooled,5,Power,https://www.gacgroup.com/en-au/,https://gacaion.com.au,Unique airy crossover height; excellent forward road view angles; highly practical boxy cargo loading profile.,Vague steering connection on highway straight-aheads; noticeable aerodynamic wind buffet noise generated from prominent side mirrors.,Available / Forecast,1200kg,https://www.gacgroup.com/en-au/?ref=evcompare_au,3.0%,carsales.com.au,https://www.gacgroup.com/en-au/test-drive,https://www.gacgroup.com/en-au/finance,Budget Direct EV,Chargefox,7.5,8.5,8,8,7.5,28 May 2026
Kia,EV3,Air,,7 Years / Unlimited,"8 Years / 160,000 km",7 Years (Renewable),Kia EV Owners Australia,49990,53490,410,58.3,31 min,SUV,142,FWD,12.3in,No,Yes,Yes,No,460,Yes,Yes,,5,Manual,https://www.kia.com/au,https://kia.com/au,Striking progressive design look; rich use of textured recycled interior fabrics; highly optimized aerodynamic range efficiency.,Basic torsion beam rear layout skips out over deep road imperfections; front tyre chirping under aggressive low-speed acceleration loads.,Available / Forecast,1000kg,https://www.kia.com/au?ref=evcompare_au,3.0%,drive.com.au,https://www.kia.com/au/find-a-dealer/book-a-test-drive,https://www.kia.com/au/offers/finance,NRMA Insurance,Chargefox / Evie,7.5,8,7,7.5,7.5,28 May 2026
Kia,EV5,Earth,,7 Years / Unlimited,"8 Years / 160,000 km",7 Years (Renewable),Kia EV Owners Australia,59990,63990,555,88.1,27 min,SUV,159,FWD,12.3in,No,Yes,Yes,No,513,Yes,Yes,Heated Only,5,Power,https://www.kia.com/au,https://kia.com/au,Highly practical squared-off family utility format; excellent localized suspension and steering retuning; highly relaxed seats.,Boxy upright silhouette incurs an aerodynamic highway penalty compared to sleeker low-slung alternatives.,Available / Forecast,1200kg,https://www.kia.com/au?ref=evcompare_au,3.0%,drive.com.au,https://www.kia.com/au/find-a-dealer/book-a-test-drive,https://www.kia.com/au/offers/finance,NRMA Insurance,Chargefox / Evie,8,7.5,8.5,8,8.5,28 May 2026
Kia,EV6,GT-Line,,7 Years / Unlimited,"8 Years / 160,000 km",7 Years (Renewable),Kia EV Owners Australia,79990,84990,504,84,18 min,SUV,167,AWD,12.3in,Yes,Yes,Yes,No,490,Yes,Yes,Heated & Cooled,5,Power,https://www.kia.com/au,https://kia.com/au,Breathtakingly fast 800V high-voltage charging speeds; highly involving sporty chassis response; highly distinct styling stance.,Tapering sportback roof constraints vertical rear cargo hauling; excessively wide turning circle; restricted view out the rear window.,Available / Forecast,1600kg,https://www.kia.com/au?ref=evcompare_au,3.5%,drive.com.au,https://www.kia.com/au/find-a-dealer/book-a-test-drive,https://www.kia.com/au/offers/finance,NRMA Insurance,Chargefox / Evie,8.5,7,8.5,9.5,8.5,28 May 2026
Hyundai,Inster,Extended,,5 Years / Unlimited,"8 Years / 160,000 km",5 Years (Renewable),Hyundai EV Owners Australia,36990,39990,355,49,30 min,Hatch,138,FWD,10.25in,No,Yes,Yes,No,280,Yes,Yes,Heated Only,4,Manual,https://www.hyundai.com/au,https://hyundai.com/au,Thoroughly distinctive neo-retro character details; ingenious slide-and-flat interior furniture configurations; effortless city parking footprint.,Narrow cabin dimensions restrict shoulder room for broader occupants; tire roar can become distinct on coarse-chip country pavement.,Available / Forecast,,https://www.hyundai.com/au?ref=evcompare_au,2.5%,drive.com.au,https://www.hyundai.com/au/en/find-a-car/book-a-test-drive,https://www.hyundai.com/au/en/finance,NRMA Insurance,Chargefox / IONIQ Boost,7,8,6.5,7,7,28 May 2026
Hyundai,Kona Electric,Extended,,5 Years / Unlimited,"8 Years / 160,000 km",5 Years (Renewable),Hyundai EV Owners Australia,54000,57500,505,64.8,43 min,SUV,148,FWD,12.3in,No,Yes,Yes,No,466,Yes,Yes,,5,Manual,https://www.hyundai.com/au,https://hyundai.com/au,Superb local ride comfort tuning compliance; highly exhaustive standard active safety catalog; predictable power delivery.,Luggage capacity ranks slightly below bespoke clean-sheet EV competitors; noticeable pricing step-up over its predecessor generation.,Available / Forecast,750kg,https://www.hyundai.com/au?ref=evcompare_au,3.0%,drive.com.au,https://www.hyundai.com/au/en/find-a-car/book-a-test-drive,https://www.hyundai.com/au/en/finance,NRMA Insurance,Chargefox / IONIQ Boost,7.5,7.5,8,7,8,28 May 2026
Hyundai,Ioniq 5,Dynamiq,,5 Years / Unlimited,"8 Years / 160,000 km",5 Years (Renewable),Hyundai EV Owners Australia,69900,74400,507,84,18 min,SUV,166,RWD,12.3in,No,Yes,Yes,No,527,Yes,Yes,Heated Only,5,Power,https://www.hyundai.com/au,https://hyundai.com/au,Fascinating lounge-like open floor architectural spaciousness; rapid battery recharge cycles; landmark retro-futuristic exterior styling.,Unwieldy wide footprint makes tight basement parking spaces a chore; early build variants completely lack a vital rear windscreen wiper.,Available / Forecast,1600kg,https://www.hyundai.com/au?ref=evcompare_au,3.5%,drive.com.au,https://www.hyundai.com/au/en/find-a-car/book-a-test-drive,https://www.hyundai.com/au/en/finance,NRMA Insurance,Chargefox / IONIQ Boost,8.5,7,8,9.5,9,28 May 2026
Hyundai,Ioniq 6,Techniq,,5 Years / Unlimited,"8 Years / 160,000 km",5 Years (Renewable),Hyundai EV Owners Australia,74900,79400,614,84,18 min,Sedan,137,RWD,12.3in,Yes,Yes,Yes,No,401,Yes,Yes,Heated Only,5,Power,https://www.hyundai.com/au,https://hyundai.com/au,Extremely low drag profile delivers spectacular long-range highway metrics; whisper-quiet cabin environment insulation.,Distinctive streamlined appearance polarizes consumer aesthetics; rear seat headroom heavily compromised by the low sweeping profile line.,Available / Forecast,1500kg,https://www.hyundai.com/au?ref=evcompare_au,3.5%,drive.com.au,https://www.hyundai.com/au/en/find-a-car/book-a-test-drive,https://www.hyundai.com/au/en/finance,NRMA Insurance,Chargefox / IONIQ Boost,9,7.5,9.5,9.5,8.5,28 May 2026
Leapmotor,B10,Style,,"7 Years / 150,000 km","8 Years / 160,000 km",7 Years (Renewable),Leapmotor Australia Owners,35990,38990,380,52,30 min,SUV,137,FWD,14.6in,No,No,Yes,No,400,Yes,Yes,,5,Manual,https://www.leapmotor.net/au,https://leapmotor.net/au,Exceptional feature-for-dollar value metrics; healthy standard battery capacity size; unadorned contemporary design styling.,Completely unfamiliar badge identity to Australian car buyers; firm low-speed ride character; steering assist feels disconnected from front wheels.,Available / Forecast,Unknown,https://www.leapmotor.net/au?ref=evcompare_au,2.5%,carsales.com.au,https://www.leapmotor.net/au/test-drive,https://www.leapmotor.net/au/finance,Budget Direct EV,Chargefox,7.5,9,7.5,8,7.5,28 May 2026
Leapmotor,B10,Design LR,,"7 Years / 150,000 km","8 Years / 160,000 km",7 Years (Renewable),Leapmotor Australia Owners,41990,44990,500,69,30 min,SUV,138,FWD,14.6in,Yes,Yes,Yes,No,400,Yes,Yes,Heated Only,5,Power,https://www.leapmotor.net/au,https://leapmotor.net/au,Exceptional feature-for-dollar value metrics; healthy standard battery capacity size; unadorned contemporary design styling.,Completely unfamiliar badge identity to Australian car buyers; firm low-speed ride character; steering assist feels disconnected from front wheels.,Available / Forecast,Unknown,https://www.leapmotor.net/au?ref=evcompare_au,3.0%,carsales.com.au,https://www.leapmotor.net/au/test-drive,https://www.leapmotor.net/au/finance,Budget Direct EV,Chargefox,7.5,9,7.5,8,7.5,28 May 2026
Leapmotor,C10,Luxury,,"7 Years / 150,000 km","8 Years / 160,000 km",7 Years (Renewable),Leapmotor Australia Owners,44990,47990,420,69.9,30 min,SUV,166,RWD,14.6in,Yes,Yes,Yes,No,435,Yes,Yes,Heated & Cooled,5,Power,https://www.leapmotor.net/au,https://leapmotor.net/au,Enormous interior space footprint for young families; couch-like seat cushion comfort; robust passive crash structure design safety.,Central menu screen lacks physical shortcut toggles; pillowy suspension layout exhibits noticeable body roll through successive curves.,Available / Forecast,1500kg,https://www.leapmotor.net/au?ref=evcompare_au,3.0%,carsales.com.au,https://www.leapmotor.net/au/test-drive,https://www.leapmotor.net/au/finance,Budget Direct EV,Chargefox,7.5,8.5,7.5,7.5,8,28 May 2026
XPeng,G6,Long Range,,"5 Years / 120,000 km","8 Years / 160,000 km",5 Years (Renewable),XPeng Owners Australia,59990,63490,570,87.5,20 min,SUV,154,RWD,14.9in,Yes,Yes,Yes,No,571,Yes,Yes,Heated & Cooled,5,Power,https://www.xpeng.com.au,https://xpeng.com,Very extensive standard equipment feature sheet; strong charging speed repeatability; premium acoustic performance from audio system.,Competent but largely characterless driving dynamics; exterior rear end styling lacks aesthetic distinction.,Available / Forecast,1500kg,https://www.xpeng.com.au?ref=evcompare_au,3.0%,carsguide.com.au,https://www.xpeng.com.au/test-drive,https://www.xpeng.com.au/finance,Budget Direct EV,Chargefox,8,7.5,8.5,9,8.5,28 May 2026
Zeekr,X,AWD,,"5 Years / 100,000 km","8 Years / 160,000 km",5 Years (Renewable),Zeekr Owners Australia,59900,63490,425,66,28 min,SUV,155,AWD,14.6in,Yes,Yes,Yes,No,362,Yes,Yes,Heated Only,5,Power,https://www.zeekr.com.au,https://zeekr.com,Highly striking high-fashion design details; ferocious dual-motor launch traction; premium luxury cabin componentry tactile touch.,Avant-garde interface buries simple convenience parameters in sub-menus; tight adult legroom configurations in the second row.,Available / Forecast,1600kg,https://www.zeekr.com.au?ref=evcompare_au,3.0%,carsales.com.au,https://www.zeekr.com.au/test-drive,https://www.zeekr.com.au/finance,Budget Direct EV,Chargefox,8,7.5,7.5,8.5,8.5,28 May 2026
Zeekr,7X,Long Range,,"5 Years / 100,000 km","8 Years / 160,000 km",5 Years (Renewable),Zeekr Owners Australia,69990,73490,600,100,15 min,SUV,167,RWD,15.6in,Yes,Yes,Yes,No,616,Yes,Yes,Heated & Cooled,5,Power,https://www.zeekr.com.au,https://zeekr.com,Imposing premium road presence; massive battery pack options offer great reassurance; world-class cabin acoustics suppression.,Substantial dynamic weight properties felt when braking hard; premium luxury pricing tier; wide packaging stretches small garage lines.,Available / Forecast,2000kg,https://www.zeekr.com.au?ref=evcompare_au,3.5%,carsales.com.au,https://www.zeekr.com.au/test-drive,https://www.zeekr.com.au/finance,Budget Direct EV,Chargefox,8.5,7,9,9.5,9,28 May 2026
Polestar,2,Long Range,https://images.evdb.com.au/polestar-2.jpg,5 Years / Unlimited,"8 Years / 160,000 km",5 Years (Renewable),Polestar Owners Australia,71400,76400,655,82,28 min,Sedan,148,RWD,11.2in,Yes,Yes,Yes,No,405,Yes,Yes,Heated Only,5,Power,https://www.polestar.com/au,https://polestar.com/au,Impeccably solid Scandinavian assembly quality; highly intuitive Android Automotive native software; engaging steering balance.,Thick central transmission tunnel layout encroaches on open legroom; wide roof pillars create prominent blind spots.,Available / Forecast,1500kg,https://www.polestar.com/au?ref=evcompare_au,3.5%,Polestar Direct,https://www.polestar.com/au/test-drive/,https://www.polestar.com/au/finance/,Allianz EV,Chargefox,7,7,7,7,7,28 May 2026
Polestar,4,Long Range,https://images.evdb.com.au/polestar-4.jpg,5 Years / Unlimited,"8 Years / 160,000 km",5 Years (Renewable),Polestar Owners Australia,81500,86900,620,100,30 min,SUV,161,RWD,15.4in,Yes,Yes,Yes,No,526,Yes,Yes,Heated Only,5,Power,https://www.polestar.com/au,https://polestar.com/au,Bold styling statement via rear window omission; state-of-the-art tech implementation; sprawling cabin width.,Total absence of a physical rear glass panel relies entirely on camera reliability; unique design themes divide buyer opinions.,Available / Forecast,2000kg,https://www.polestar.com/au?ref=evcompare_au,3.5%,Polestar Direct,https://www.polestar.com/au/test-drive/,https://www.polestar.com/au/finance/,Allianz EV,Chargefox,7,7,7,7,7,28 May 2026
Volvo,EX30,Single Motor,,5 Years / Unlimited,"8 Years / 160,000 km",5 Years (Renewable),Volvo EV Owners Australia,59990,63990,476,69,26 min,SUV,157,RWD,12.3in,No,Yes,Yes,No,318,Yes,Yes,,5,Manual,https://www.volvocars.com/au,https://volvocars.com/au,Perfect pocket-sized urban packaging format; highly imaginative recycled material trim motifs; explosive acceleration performance potential.,Single central display controls mirror glass adjustments and speedometer readouts; window switches concentrated into center console layout.,Available / Forecast,1000kg,https://www.volvocars.com/au?ref=evcompare_au,3.0%,drive.com.au,https://www.volvocars.com/au/test-drive,https://www.volvocars.com/au/finance,Volvo Cars Insurance,Chargefox / Evie,8,7.5,7.5,8,8,28 May 2026
Volvo,EX90,Twin Motor,,5 Years / Unlimited,"8 Years / 160,000 km",5 Years (Renewable),Volvo EV Owners Australia,125000,132000,580,111,30 min,SUV,210,AWD,14.5in,Yes,Yes,Yes,No,310,Yes,Yes,Heated Only,7,Power,https://www.volvocars.com/au,https://volvocars.com/au,Genuine premium three-row 7-seater luxury environment; advanced safety sensor suite integration; majestic long-haul cabin serenity.,Commands a premium pricing bracket; immense footprint around narrow city streets; significant absolute power consumption metrics.,Available / Forecast,2200kg,https://www.volvocars.com/au?ref=evcompare_au,4.0%,drive.com.au,https://www.volvocars.com/au/test-drive,https://www.volvocars.com/au/finance,Volvo Cars Insurance,Chargefox / Evie,8.5,6.5,8.5,8.5,9.5,28 May 2026
BMW,iX1,xDrive30,,5 Years / Unlimited,"8 Years / 160,000 km",3 Years,BMW EV Owners Australia,84900,89900,400,65,29 min,SUV,163,AWD,10.7in,Yes,Yes,Yes,No,490,Yes,Yes,Heated Only,5,Power,https://www.bmw.com.au,https://bmw.com.au,Reassuringly familiar conventional luxury execution; highly positive hydraulic steering weight feedback; beautifully integrated dual displays.,Adapted combustion-engine architecture retains a bulky center floor hump; absolute range numbers lag behind purpose-built EV platforms.,Available / Forecast,1200kg,https://www.bmw.com.au?ref=evcompare_au,3.5%,drive.com.au,https://www.bmw.com.au/en/topics/offers-and-help/bmw-test-drive.html,https://www.bmw.com.au/en/topics/offers-and-help/bmw-financial-services.html,BMW Insurance,BMW Charging / Chargefox,7.5,6.5,7,7.5,8.5,28 May 2026
BMW,i4,eDrive35,,5 Years / Unlimited,"8 Years / 160,000 km",3 Years,BMW EV Owners Australia,85900,90900,430,67,31 min,Sedan,156,RWD,14.9in,Yes,Yes,Yes,No,470,Yes,Yes,Heated Only,5,Power,https://www.bmw.com.au,https://bmw.com.au,Sensational classic sports sedan driver-focused connection; elegant traditional proportions; exceptionally insulated cabin environment.,Tight second-row footwell entry properties; high unladen weight signature felt when pushing hard through consecutive tight bends.,Available / Forecast,1600kg,https://www.bmw.com.au?ref=evcompare_au,3.5%,drive.com.au,https://www.bmw.com.au/en/topics/offers-and-help/bmw-test-drive.html,https://www.bmw.com.au/en/topics/offers-and-help/bmw-financial-services.html,BMW Insurance,BMW Charging / Chargefox,8.5,7,7.5,8,9,28 May 2026
BMW,iX,xDrive50,,5 Years / Unlimited,"8 Years / 160,000 km",3 Years,BMW EV Owners Australia,135900,142900,630,111.5,35 min,SUV,177,AWD,14.9in,Yes,Yes,Yes,No,500,Yes,Yes,Heated & Cooled,5,Power,https://www.bmw.com.au,https://bmw.com.au,Magnificently quiet lounge-style cabin sanctuary; top-tier ride isolation control; highly unique visual character themes.,Highly polarizing front kidney grille aesthetics; significant vehicle mass requires careful low-speed placement; expensive options structure.,Available / Forecast,2500kg,https://www.bmw.com.au?ref=evcompare_au,4.0%,drive.com.au,https://www.bmw.com.au/en/topics/offers-and-help/bmw-test-drive.html,https://www.bmw.com.au/en/topics/offers-and-help/bmw-financial-services.html,BMW Insurance,BMW Charging / Chargefox,9,6.5,9,8.5,9.5,28 May 2026
Mercedes-Benz,EQA,250,,5 Years / Unlimited,"8 Years / 160,000 km",5 Years,Mercedes-Benz EV Owners,84900,89900,524,70.5,32 min,SUV,135,FWD,10.25in,Yes,Yes,Yes,No,340,Yes,Yes,Heated Only,5,Power,https://www.mercedes-benz.com.au,https://mercedes-benz.com.au,First-class front seat cushion support; high recognizable brand prestige; remarkably silky power delivery parameters.,Elevated luggage floor curtails absolute boot volume; maximum DC fast charging speed curve is surpassed by newer competitors.,Available / Forecast,750kg,https://www.mercedes-benz.com.au?ref=evcompare_au,3.5%,carsales.com.au,https://www.mercedes-benz.com.au/passengercars/mercedes-benz-cars/test-drive.html,https://www.mercedes-benz.com.au/passengercars/mercedes-benz-cars/financial-services.html,Mercedes-Benz Insurance,Mercedes Me Charge,7.5,6.5,8,7,8.5,28 May 2026
Mercedes-Benz,EQE SUV,350,,5 Years / Unlimited,"10 Years / 250,000 km",5 Years,Mercedes-Benz EV Owners,134900,141900,539,89,32 min,SUV,165,AWD,12.8in,Yes,Yes,Yes,No,520,Yes,Yes,Heated & Cooled,5,Power,https://www.mercedes-benz.com.au,https://mercedes-benz.com.au,Vast futuristic Hyperscreen dashboard options; incredible air suspension bump absorption properties; peaceful high-speed cruising.,Positions itself in a high pricing category; haptic steering wheel button controllers can feel finicky to engage under pressure.,Available / Forecast,1800kg,https://www.mercedes-benz.com.au?ref=evcompare_au,4.0%,carsales.com.au,https://www.mercedes-benz.com.au/passengercars/mercedes-benz-cars/test-drive.html,https://www.mercedes-benz.com.au/passengercars/mercedes-benz-cars/financial-services.html,Mercedes-Benz Insurance,Mercedes Me Charge,8.5,6.5,8.5,8,9.5,28 May 2026
Audi,Q4 e-tron,45,,5 Years / Unlimited,"8 Years / 160,000 km",6 Years,Audi EV Owners Australia,88300,93300,562,82,28 min,SUV,146,RWD,11.6in,Yes,Yes,Yes,No,520,Yes,Yes,Heated Only,5,Power,https://www.audi.com.au,https://audi.com.au,Sensible everyday premium ergonomic luxury layouts; very natural control weights; excellent high-speed highway composure.,Delayed local market arrival timeline; cabin software UI themes feel a generation behind newly launched electric vehicle alternatives.,Available / Forecast,1000kg,https://www.audi.com.au?ref=evcompare_au,3.5%,carsales.com.au,https://www.audi.com.au/au/web/en/test-drive.html,https://www.audi.com.au/au/web/en/tools/financial-services.html,Allianz EV,Volkswagen Group / Chargefox,8,6.5,8.5,8,8.5,28 May 2026
Audi,e-tron GT,quattro,,5 Years / Unlimited,"8 Years / 160,000 km",6 Years,Audi EV Owners Australia,145000,152000,487,93.4,22 min,Sedan,192,AWD,10.1in,Yes,Yes,Yes,No,405,Yes,Yes,Heated Only,5,Power,https://www.audi.com.au,https://audi.com.au,Incredible continent-crushing grand touring posture; dramatic sports proportions; lightning fast high-voltage battery charging performance curves.,Wide physical width footprint creates anxiety in multi-story parking zones; small trunk aperture; premium pricing barrier.,Available / Forecast,,https://www.audi.com.au?ref=evcompare_au,4.0%,carsales.com.au,https://www.audi.com.au/au/web/en/test-drive.html,https://www.audi.com.au/au/web/en/tools/financial-services.html,Allianz EV,Volkswagen Group / Chargefox,9,6,7.5,9.5,9,28 May 2026
Porsche,Macan Electric,4,,5 Years / Unlimited,"8 Years / 160,000 km",5 Years,Porsche EV Owners Australia,133700,140700,613,100,21 min,SUV,163,AWD,10.9in,Yes,Yes,Yes,No,540,Yes,Yes,Heated Only,5,Power,https://www.porsche.com/australia,https://porsche.com/australia,Sports car tier chassis balance wrapped in a crossover body; blistering high-voltage charging speeds; perfect fit and finish.,Expensive standard options list pricing structure; raw practical utility is outclassed by significantly cheaper platform rivals.,Available / Forecast,2000kg,https://www.porsche.com/australia?ref=evcompare_au,4.0%,Porsche Direct,https://www.porsche.com/australia/models/taycan/,https://www.porsche.com/australia/aboutporsche/porschefinancialservices/,Porsche Insurance,Porsche Charging / Chargefox,9,6,9,9.5,9,28 May 2026
Porsche,Taycan,RWD,,5 Years / Unlimited,"8 Years / 160,000 km",5 Years,Porsche EV Owners Australia,175100,183100,566,89,18 min,Sedan,157,RWD,16.8in,Yes,Yes,Yes,No,407,Yes,Yes,Heated Only,4,Power,https://www.porsche.com/australia,https://porsche.com/australia,The absolute benchmark for enthusiast electric vehicle connection; incredible low-slung handling center; sublime steering accuracy.,Demands a premium financial capital acquisition; rear row space is highly intimate; options catalog adds substantial price weight.,Available / Forecast,,https://www.porsche.com/australia?ref=evcompare_au,4.0%,Porsche Direct,https://www.porsche.com/australia/models/taycan/,https://www.porsche.com/australia/aboutporsche/porschefinancialservices/,Porsche Insurance,Porsche Charging / Chargefox,9.5,6,8.5,9.5,9.5,28 May 2026*/;

function parseCSVLine(line: string): string[] {
  const result: string[] = [];
  let current = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (char === '"') {
      inQuotes = !inQuotes;
    } else if (char === ',' && !inQuotes) {
      result.push(current.trim());
      current = "";
    } else {
      current += char;
    }
  }
  result.push(current.trim());
  return result;
}

export const REAL_CAR_PHOTO_IDS = [
  "photo-1503376780353-7e6692767b70",
  "photo-1617788138017-80ad40651399",
  "photo-1580273916550-e323be2ae537",
  "photo-1552519507-da3b142c6e3d",
  "photo-1549399542-7e3f8b79c341",
  "photo-1533473359331-0135ef1b58bf",
  "photo-1542282088-72c9c27ed0cd",
  "photo-1618843479313-40f8afb4b4d8",
  "photo-1606016159991-dfe4f2746ad5",
  "photo-1619767886558-efdc259cde1a",
  "photo-1541899481282-d53bffe3c35d",
  "photo-1605558158359-074cd06bf40e",
  "photo-1568605114967-8130f3a36994",
  "photo-1609521263047-f8f205293f24",
  "photo-1590362891991-f776e747a588",
  "photo-1603386329225-868f9b1ee6c9",
  "photo-1555215695-3004980ad54e",
  "photo-1567818735868-e71b99932e29",
  "photo-1525609004556-c46c7d6cf0a3",
  "photo-1688649933726-307a514d2a13",
  "photo-1714470295627-bad3d706dd63",
  "photo-1695662104523-74d30c5e1cf3",
  "photo-1675713295963-edb799e5cacd",
  "photo-1702580795325-1e3e78b7eeda",
  "photo-1607603731681-41689945a80e",
  "photo-1610647752607-3c739f26485b",
  "photo-1612462215643-fc052fa0eb48",
  "photo-1601362840469-51e4d8d59085",
  "photo-1554744512-d6c603f27c54",
  "photo-1611245657388-349fce8f45a7",
  "photo-1502161911419-f9d94f12f0ec",
  "photo-1611245749455-dbe6b8bb8d2e",
  "photo-1594070319944-7c0c618e2262",
  "photo-1558441719-ff340554dfc6",
  "photo-1583121274602-3e2820c69888",
  "photo-1492144534655-ae79c964c9d7",
  "photo-1553440569-bcc63803a83d",
  "photo-1494976388531-d1058094e2fd",
  "photo-1511919884226-fd3cad34687c",
  "photo-1614162692292-7ac56d7f7f1e",
  "photo-1562591176-507faab7003c",
  "photo-1514316454349-750a7fd3da3a",
  "photo-1532581291347-9c39cf10a73c",
  "photo-1526726538690-5cbf9a601944",
  "photo-1615887023516-9b6bcd559e87",
  "photo-1549399542-7e3f8b79c341",
  "photo-1581540222194-0def21cd13a6",
  "photo-1606220838315-056192d5e927",
  "photo-1605558158359-074cd06bf40e",
  "photo-1567818735868-e71b99932e29"
];

export function getCuratedVehicleImage(brand: string, model: string, existingImageUrl?: string, stylePreference?: string, bodyType?: string): string {
  const b = (brand || "").toLowerCase().trim();
  const m = (model || "").toLowerCase().trim();
  const bt = (bodyType || "").toLowerCase().trim();
  const style = (stylePreference || "studio").toLowerCase().trim();

  // Check for client-side user uploaded image overrides
  try {
    const lookupKey = `ev_custom_img_${b}_${m}`.replace(/[^a-z0-9]+/g, "_");
    const stored = localStorage.getItem(lookupKey);
    if (stored) return stored;

    // Check with optional trim pattern if stored under exact ID
    const simpleKey = `${b}-${m}`.replace(/[^a-z0-9]+/g, "-");
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith("ev_custom_img_") && k.toLowerCase().includes(simpleKey)) {
        const val = localStorage.getItem(k);
        if (val) return val;
      }
    }
  } catch (e) {
    // ignore potential localStorage permissions issues on locked frames
  }

  // Helper for stable deterministic hash based on brand + model
  const str = `${b} ${m}`.trim() || "ev";
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = str.charCodeAt(i) + ((hash << 5) - hash);
  }
  const stableIndex = Math.abs(hash);

  // Detect category from bodyType, model name, or fallback
  const isSuv = bt.includes("suv") || bt.includes("van") || bt.includes("truck") || bt.includes("ute") || m.includes("atto 3") || m.includes("model y") || m.includes("ex5") || m.includes("ev5") || m.includes("ioniq 5") || m.includes("ex30") || m.includes("ex90") || m.includes("ix1") || m.includes("eqe") || m.includes("q4") || m.includes("macan") || m.includes("g6") || m.includes("b10") || m.includes("c15") || m.includes("7x") || m.includes("zs") || m.includes("v") || m.includes("edeliver") || m.includes("transit") || m.includes("sprinter");
  const isSedanOrSports = bt.includes("sedan") || bt.includes("coupe") || bt.includes("performance") || m.includes("seal") || m.includes("model 3") || m.includes("i4") || m.includes("ioniq 6") || m.includes("e-tron gt") || m.includes("taycan") || m.includes("polestar 2") || m.includes("polestar 4");

  let pool: string[] = [];

  if (style === "cartoon") {
    if (isSuv) {
      pool = [
        "photo-1625211013054-2c6dbc53386e", // clay model orange SUV
        "photo-1568605114967-8130f3a36994", // yellow toy offroad buggy
        "photo-1533473359331-0135ef1b58bf", // dynamic green toy car
        "photo-1594732832278-abd644401426"  // red block model crossover
      ];
    } else if (isSedanOrSports) {
      pool = [
        "photo-1626290058343-ae71dc75156c", // sleek render blue/red sports car
        "photo-1614064641938-3bbee52942c7", // isometric purple vector
        "photo-1511919884226-fd3cad34687c", // dynamic glowing red sports render
        "photo-1627454820516-dc767bcb4d3e"  // sleek dark minimalist render
      ];
    } else {
      pool = [
        "photo-1619767886558-efdc259cde1a", // orange city EV toy
        "photo-1551524559-8af4e6624178", // blue miniature profile
        "photo-1616422285623-13ff0162193c", // cute mint green car
        "photo-1486496146582-9ffcd0b2b2b7"  // red beetle cute toy
      ];
    }
  } else if (style === "neon") {
    if (isSuv) {
      pool = [
        "photo-1511919884226-fd3cad34687c", // cyberpunk purple/pink highlights
        "photo-1583121274602-3e2820c69888", // neon tail lights
        "photo-1562141961-b6d14f2e8946", // bright electric laser headlights SUV
        "photo-1618005182384-a83a8bd57fbe"  // grid reflection body lines
      ];
    } else if (isSedanOrSports) {
      pool = [
        "photo-1518770660439-4636190af475", // high tech glowing lines luxury sports
        "photo-1606016159991-dfe4f2746ad5", // purple laser overlay hyper sports car
        "photo-1503376780353-7e6692767b70", // neon headlights reflectionTaycan
        "photo-1580273916550-e323be2ae537"  // glowing electric sapphire body front
      ];
    } else {
      pool = [
        "photo-1542282088-fe8426682b8f", // rainy neon street reflection compact hatch
        "photo-1619767886558-efdc259cde1a", // neon lit orange mini profile
        "photo-1549399542-7e3f8b79c341", // dynamic wet high street under artificial laser lights
        "photo-1533473359331-0135ef1b58bf"  // toxic asset green custom grid
      ];
    }
  } else if (style === "anime") {
    if (isSuv) {
      pool = [
        "photo-1563089145-599997674d42", // retro 80s anime pastel sky SUV
        "photo-1579783900882-c0d3dad7b119", // vibrant high saturation concept paint crossover
        "photo-1507034589631-9433cc6bc453", // warm hand-drawn retro van profile
        "photo-1607604276583-eef5d076aa5f"  // comic vintage ink outlines crossover
      ];
    } else if (isSedanOrSports) {
      pool = [
        "photo-1607604276583-eef5d076aa5f", // vintage cel-shaded drift car style
        "photo-1534447677768-be436bb09401", // high speed anime sunset drive Taycan/Sports
        "photo-1618005182384-a83a8bd57fbe", // conceptual speedlines vector styling
        "photo-1511919884226-fd3cad34687c"  // high contrast comic red sports paint
      ];
    } else {
      pool = [
        "photo-1502877338535-766e1452684a", // bold retro red pop-art graphic
        "photo-1551355738-7829dee3f153", // cartoon comic city hatch illustration
        "photo-1619767886558-efdc259cde1a", // bright cute orange vector pop art
        "photo-1616422285623-13ff0162193c"  // pastel anime profile toy car
      ];
    }
  } else if (style === "schematic") {
    if (isSuv) {
      pool = [
        "photo-1616401784845-180882ba9ba8", // architectural layout drafting wireframe
        "photo-1544725176-7c40e5a71c5e", // engineering mechanical blueprint grid overlay
        "photo-1531403009284-440f080d1e12", // detailed industrial CAD specs
        "photo-1581092921461-eab62e97a780"  // technical grid SUV layout lines
      ];
    } else if (isSedanOrSports) {
      pool = [
        "photo-1506784983877-45594efa4cbe", // laser blue structure schematic
        "photo-1614064641938-3bbee52942c7", // 3D engineering line structural mesh
        "photo-1581092921461-eab62e97a780", // technical drafting isometric grid lines
        "photo-1635070041078-e363dbe005cb"  // green laser cyberspace line wireframe
      ];
    } else {
      pool = [
        "photo-1618005182384-a83a8bd57fbe", // symmetrical precise alignment lines
        "photo-1635070041078-e363dbe005cb", // cybersecurity digital matrix mesh grid
        "photo-1614064641938-3bbee52942c7", // architectural 3D CAD draft
        "photo-1544725176-7c40e5a71c5e"  // grid blueprint detail compact
      ];
    }
  } else {
    // Showroom Studio (Default premium)
    if (isSuv) {
      pool = [
        "photo-1590362891991-f776e747a588", // luxury showroom dark gray SUV
        "photo-1533473359331-0135ef1b58bf", // bright off-roading SUV profile
        "photo-1611245657388-349fce8f45a7", // white high-end EV crossover
        "photo-1525609004556-c46c7d6cf0a3"  // titanium grey side profile EV
      ];
    } else if (isSedanOrSports) {
      pool = [
        "photo-1617788138017-80ad40651399", // dark model S / Taycan front angle
        "photo-1614162692292-7ac56d7f7f1e", // clean white profile sedan studio
        "photo-1503376780353-7e6692767b70", // premium performance taycan silver sheen
        "photo-1580273916550-e323be2ae537"  // luxury sports sapphire blue sedan front
      ];
    } else {
      pool = [
        "photo-1549399542-7e3f8b79c341", // sporty modern hatch yellow front view
        "photo-1591123720164-de1348028a11", // silver city hatchback profile
        "photo-1595206133361-b1fe343e5e23", // bright blue compact urban hatch
        "photo-1605558158359-074cd06bf40e"  // high range mint green micro hatch
      ];
    }
  }

  const index = stableIndex % pool.length;
  const chosenId = pool[index];
  return `https://images.unsplash.com/${chosenId}?auto=format&fit=crop&q=80&w=800`;
}

export function getFallbackImage(brandOrBodyType: string): string {
  const norm = brandOrBodyType.toLowerCase().trim();
  const parts = norm.split(" ");
  const brand = parts[0] || "";
  const model = parts.slice(1).join(" ") || "";
  return getCuratedVehicleImage(brand, model);
}

function mapBodyType(brand: string, model: string, bodyStyle: string): "Hatchback" | "Sedan" | "Compact SUV" | "Medium SUV" | "Large SUV" | "Performance" | "Van" | "Ute / Truck" {
  const s = bodyStyle.toLowerCase();
  const m = model.toLowerCase();
  if (s.includes("hatch")) return "Hatchback";
  if (s.includes("sedan")) return "Sedan";
  if (s.includes("van") || m.includes("edeliver") || m.includes("transit") || m.includes("sprinter") || m.includes("scudo") || m.includes("partner") || m.includes("combo")) return "Van";
  if (s.includes("ute") || s.includes("truck") || s.includes("pickup") || m.includes("et60") || m.includes("shark") || m.includes("foton") || m.includes("cybertruck")) return "Ute / Truck";
  if (s.includes("performance") || s.includes("sport") || m.includes("taycan") || m.includes("e-tron gt")) return "Performance";
  
  if (s.includes("suv") || true) {
    if (m.includes("atto 2") || m.includes("zs") || m.includes("ev3") || m.includes("kona") || m.includes("b10") || m.includes("zeekr x") || m.includes("ex30") || m.includes("ix1") || m.includes("eqa")) {
      return "Compact SUV";
    }
    if (m.includes("atto 3") || m.includes("sealion") || m.includes("model y") || m.includes("s6") || m.includes("ex5") || m.includes("aion v") || m.includes("ev5") || m.includes("ioniq 5") || m.includes("c10") || m.includes("g6") || m.includes("zeekr 7x") || m.includes("polestar 4") || m.includes("q4") || m.includes("macan")) {
      return "Medium SUV";
    }
    if (m.includes("009") || m.includes("ev6") || m.includes("ex90") || m.includes("ix") || m.includes("eqe")) {
      return "Large SUV";
    }
    return "Medium SUV";
  }
  return "Medium SUV";
}

function getModelSpecificProsAndCons(brand: string, model: string, rangeWLTP: number, efficiencyWhKm: number, priceMSRP: number, bodyType: string): { pros: string[]; cons: string[] } {
  const b = brand.toLowerCase();
  const m = model.toLowerCase();

  // Initialize defaults first
  let prosList: string[] = [];
  let consList: string[] = [];

  // MG4
  if (b.includes("mg") && m.includes("mg4")) {
    prosList.push("Superb rear-drive chassis handling and dynamic agility");
    prosList.push("Outstanding value-for-money entry pricing");
    if (m.includes("xpower")) {
      prosList.push("Ferocious dual-motor supercar-level acceleration");
      consList.push("Slightly bouncy suspension over high-frequency undulating roads");
      consList.push("Higher electricity draw when driven aggressively");
    } else {
      consList.push("Some cabin screens bury vital controls in deep menus");
      consList.push("Slight software lag on initial system startup");
    }
  }
  // BYD Atto / Dolphin / Seal
  else if (b.includes("byd")) {
    if (m.includes("atto 1")) {
      prosList.push("Extremely budget-friendly entry price to electric motoring");
      prosList.push("Ultra-compact dimensions for effortless city lane parking");
      consList.push("Lower absolute boot space and cargo volume compared to larger SUVs");
      consList.push("Simpler rear torsion beam suspension feels firm over potholes");
    } else if (m.includes("atto 2")) {
      prosList.push("Elevated SUV ride height with compact, easy-to-manoeuvre footprint");
      prosList.push("Sleek modern dashboard with rotatable screen");
      consList.push("Modest highway acceleration compared to dual-motor setups");
      consList.push("Relatively firm low-speed ride quality");
    } else if (m.includes("atto") || m.includes("atto 3")) {
      prosList.push("Imaginative high-style cabin with premium build features");
      prosList.push("Supple city ride isolation and comfortable seats");
      consList.push("Touch screen response has minor learning curve for shortcuts");
      consList.push("Front-wheel drive traction limits cornering grip on wet surfaces");
    } else if (m.includes("dolphin")) {
      prosList.push("Very competitive price-to-range ratio for standard commuters");
      prosList.push("Compliant and easy-to-park urban dimensions");
      consList.push("Budget-oriented eco tires lack sharp dynamic dry cornering feedback");
      consList.push("Limited high-speed highway sound insulation at cabin borders");
    } else if (m.includes("seal")) {
      prosList.push("Extremely sleek drag profile with rapid point-to-point throttle response");
      prosList.push("Exceptional structural chassis stiffness and cabin quietness");
      consList.push("Coupe silhouette limits rear seat headroom for tall adults");
      consList.push("Slightly shallow rear trunk loading aperture");
    } else { // Sealion etc.
      prosList.push("Comfortable family room layout with high cargo capacity");
      prosList.push("Rotatable screen console has excellent map visualization");
      consList.push("Noticeable body lean through tight successive roundabouts");
      consList.push("High energy consumption compared to lower-ride sedans");
    }
  }
  // Tesla
  else if (b.includes("tesla")) {
    if (m.includes("model 3")) {
      prosList.push("Excellent aerodynamic energy efficiency benchmark");
      prosList.push("Sublime supercharger navigation and route coverage pre-planning");
      consList.push("Lack of traditional behind-wheel gauge screen requires console checks");
      consList.push("Removal of steering stalks for indicators has user learning curve");
    } else { // Model Y
      prosList.push("Industry-leading spacious cargo storage and flat folding seat footprint");
      prosList.push("Exceptional glass viewport glasshouse visibility on highways");
      consList.push("Stiff suspension setup registers sharp road seams readily");
      consList.push("Crystalline glass roof lacks a mechanical internal fabric shade");
    }
  }
  // Geely
  else if (b.includes("geely")) {
    prosList.push("Incredibly polished luxury-style ride isolation calibration");
    prosList.push("Solid assembly build standards exceeding typical category trends");
    consList.push("Proprietary system software layout lacks logical shortcut paths");
    consList.push("Electric power steering feels slightly artificial in high-speed corners");
  }
  // GAC Aion
  else if (b.includes("gac") || b.includes("aion")) {
    prosList.push("Astounding second-row legroom comfort within a compact footprint");
    prosList.push("Clean architectural cabin visual styling and premium seating layout");
    consList.push("Completely fresh brand badge profile currently unestablished in local markets");
    consList.push("Heavy reliance on touchscreen operations can distract while driving");
  }
  // Kia
  else if (b.includes("kia")) {
    if (m.includes("ev3")) {
      prosList.push("Unique textured cabin accents and sustainable interior materials");
      prosList.push("Sleek futuristic design and competitive highway range metrics");
      consList.push("Simple torsion beam rear suspension skips slightly over sharp bumps");
      consList.push("Front wheels can lose traction momentarily on wet aggressive starts");
    } else if (m.includes("ev5")) {
      prosList.push("Highly practical squared versatile cargo compartment");
      prosList.push("Invaluable local Australian steering and suspension tuning compliance");
      consList.push("Boxy styling causes slightly more wind noise at 110km/h");
      consList.push("Infotainment interface can feel overly busy and dense");
    } else if (m.includes("ev6")) {
      prosList.push("Pioneering 800V architecture for rapid high-speed charger turnarounds");
      prosList.push("Dynamic sporty driving dynamics with involving steering feedback");
      consList.push("Swept curving roofline reduces outright vertical rear cubic space");
      consList.push("Wide turning circle poses challenges in narrow driveway spots");
    } else {
      prosList.push("Solid build quality and reassuring longer local warranty period");
      prosList.push("Excellent cabin layout layout and simple switch controls");
      consList.push("Relatively conservative design lines lack visual distinction");
      consList.push("Slightly premium price tag relative to direct competitors");
    }
  }
  // Hyundai
  else if (b.includes("hyundai")) {
    if (m.includes("inster")) {
      prosList.push("Playful neo-retro design cues and sliding flexible console furniture");
      prosList.push("Amazingly nimble urban parking circle");
      consList.push("Compromised shoulder space for wider adult passengers");
      consList.push("Elevated cabin tire noise on rough coarse-chip asphalt");
    } else if (m.includes("kona")) {
      prosList.push("Very approachable traditional dashboard ergonomics");
      prosList.push("Comprehensive active safety suite and predictable daily throttle mapping");
      consList.push("Luggage capacity margins are lower than clean-sheet EV builds");
      consList.push("Bland engine bay packaging adapted from standard combustion platform");
    } else if (m.includes("ioniq 5")) {
      prosList.push("Lounge-like open flat floor layout with high absolute spaciousness");
      prosList.push("Distinct pixel styling theme with dramatic road stance presence");
      consList.push("Very wide profile can feel tight inside multi-story parking lanes");
      consList.push("Rear windshield lacks a wiper blade on earlier variants");
    } else if (m.includes("ioniq 6")) {
      prosList.push("Ultra-low aerodynamic drag delivers outstanding freeway range");
      prosList.push("Wonderfully insulated high-speed cabin quietness");
      consList.push("Streamlined swoop design compromises second-row adult headroom");
      consList.push("Highly polarized styling divide can limit eventual resale appeal");
    } else {
      prosList.push("Highly dependable battery management safety standards");
      prosList.push("Highly localized suspension damper tuning profiles");
      consList.push("Styling is functional but less daring than recent releases");
      consList.push("Warranty period lags slightly behind Chinese competitor metrics");
    }
  }
  // Volvo
  else if (b.includes("volvo")) {
    if (m.includes("ex30")) {
      prosList.push("Punchy acceleration dynamics and high-grade cabin soundbar");
      prosList.push("Extremely sustainable material composition and compact agile dimensions");
      consList.push("Speeds and settings consolidated onto single central screen");
      consList.push("Window physical controllers centered rather than on armrests");
    } else if (m.includes("ex90")) {
      prosList.push("Magnificent luxury three-row layout with high safety sensor arrays");
      prosList.push("Serene cabin silence with high-comfort active weight suppression");
      consList.push("Large footprint requires significant garage dimensions");
      consList.push("Substantial purchase premium commands capital budget lines");
    } else {
      prosList.push("High level of classic luxury appointment and material weight");
      prosList.push("Excellent integrated Google Automotive connectivity apps");
      consList.push("Adapted platform holds a center floor hump inside the second row");
      consList.push("Realistic range values are lower than bespoke electric designs");
    }
  }
  // BMW
  else if (b.includes("bmw")) {
    if (m.includes("i4")) {
      prosList.push("Sensational classic sports sedan driver connection");
      prosList.push("Superbly insulated cabin environment acoustics");
      consList.push("Restricted second-row legroom footwell entry points");
      consList.push("Adapted platform inherits a high driveshaft interior floor hump");
    } else if (m.includes("ix1")) {
      prosList.push("Reassuringly conventional dashboard dials and leather seating touch");
      prosList.push("Assertive steering responses with great road tracking");
      consList.push("Interior floor hump limits comfortable central rear seat ride");
      consList.push("DC charge speed curves drop quickly at higher battery states");
    } else { // iX
      prosList.push("Extremely quiet luxury lounge layout that floats over bumps");
      prosList.push("Hand-crafted cabin textures and excellent system displays");
      consList.push("Highly polarizing front kidney grille aesthetics");
      consList.push("Substantial overall vehicle weight requires cautious braking distance");
    }
  }
  // Polestar
  else if (b.includes("polestar")) {
    if (m.includes("2")) {
      prosList.push("Rock-solid Scandinavian assembly feel and clean material texture");
      prosList.push("Intuitive native Google system with great voice control");
      consList.push("Prominent center console structure limits open knee space");
      consList.push("Thick roof pillars create substantial blind spots to the rear");
    } else { // Polestar 4
      prosList.push("Bold luxury design language with sprawling interior seating width");
      prosList.push("Very high tactile quality surfaces and rapid steering turn-in");
      consList.push("Total elimination of back glass relies fully on digital camera screen");
      consList.push("Higher learning curve for interface layout shortcuts");
    }
  }
  // Leapmotor
  else if (b.includes("leapmotor")) {
    prosList.push("Extremely high feature-to-dollar specifications spreadsheet value");
    prosList.push("Comfortable suspension setup optimized for typical daily roads");
    consList.push("Badge is highly unfamiliar to average prospective buyers");
    consList.push("Slightly floaty body control over consecutive highway crests");
  }
  // Xpeng
  else if (b.includes("xpeng")) {
    prosList.push("Exhaustive standard luxury equipment list and great audio power");
    prosList.push("Consistently high battery charging speeds across various chargers");
    consList.push("Lacks a highly distinct driving character or active road connection");
    consList.push("Rear visual styling is plain relative to premium competitors");
  }
  // Zeekr
  else if (b.includes("zeekr")) {
    if (m.includes("x")) {
      prosList.push("Highly striking avant-garde cabin accents");
      prosList.push("Ferocious dual-motor take-off pull on AWD variants");
      consList.push("Intimate legroom limits comfort for tall second-row passengers");
      consList.push("System controls can bury simple daily functions under menus");
    } else { // 7X
      prosList.push("Imposing premium road presence and massive battery storage options");
      prosList.push("First-class quietness with exceptional road shock absorbing");
      consList.push("Noticeable weight weight shift when stopping quickly under load");
      consList.push("Premium pricing margin sits near higher luxury category tags");
    }
  }
  // Porsche
  else if (b.includes("porsche")) {
    prosList.push("Sublime steering accuracy and dynamic sports-car handling bench");
    prosList.push("World-class build tolerances, material pairings, and rapid DC curve");
    consList.push("Commands severe financial premiums with expensive options catalog");
    consList.push("Absolute cabin cabin utility capacity is lower than boxy rivals");
  }
  // Audi
  else if (b.includes("audi")) {
    prosList.push("Sensible everyday premium human ergonomics and luxury finishes");
    prosList.push("Refined highway ride tracking and confident tracking");
    consList.push("Delayed local release timeline relative to continental launches");
    consList.push("Software panel layout looks slightly busy compared to modern clean panels");
  }
  // Mercedes-Benz
  else if (b.includes("mercedes")) {
    prosList.push("First-class front seats and highly recognizable premium classic prestige");
    prosList.push("Remarkably silky motor torque delivery with soft pedal calibration");
    consList.push("Sits within a premium luxury bracket requiring higher capital budgets");
    consList.push("Elevated trunk floor slightly curtails vertical cargo load volumes");
  }
  // Mazda
  else if (b.includes("mazda")) {
    prosList.push("Boutique cabin featuring sustainable natural heritage cork inserts");
    prosList.push("Lighter weight delivers extremely nimble and car-like handling");
    prosList.push("Physical climate controls and tactile dials offer superb premium feedback");
    consList.push("Driving range of 224 km severely limits regional or inter-city travel");
    consList.push("Unique rear freestyle doors require opening front doors first to exit");
  }
  // Xiaomi
  else if (b.includes("xiaomi")) {
    prosList.push("Seamless flagship smartphone ecosystem integration and lightning OS");
    prosList.push("Exceptional supercar-tier aerodynamic efficiency and straight-line pull");
    consList.push("Currently lacks an established national dealership and servicing network");
    consList.push("Ultra-low sports seating position compromises entry and exit convenience");
  }
  // Deepal
  else if (b.includes("deepal")) {
    prosList.push("Futuristic design paired with high-definition pivoting infotainment screen");
    prosList.push("Highly competitive pricing with generous standard premium amenities");
    consList.push("Slightly busy steering assistant calibration on highway curves");
    consList.push("Ride can transmit high-frequency road vibrations over coarse asphalt");
  }
  // Denza
  else if (b.includes("denza")) {
    prosList.push("Palatial executive sliding second-row lounge chairs with touchscreen controls");
    prosList.push("Whisper-quiet cabin isolation with active noise suppression");
    consList.push("Substantial footprint demands extreme caution in narrow parking lanes");
    consList.push("Heavy absolute curb weight impacts agile low-speed direction changes");
  }
  // GWM / Ora
  else if (b.includes("gwm") || b.includes("ora")) {
    prosList.push("Adorable retro-chic styling with distinctive round lighting signature");
    prosList.push("Highly accessible entry-level price point and low ongoing charge costs");
    consList.push("Overly chatty lane keeping active safety beeps require menu silencing");
    consList.push("Modest DC peak charging rate curve limits long freeway hop efficiency");
  }
  // LDV
  else if (b.includes("ldv")) {
    prosList.push("Immense square commercial cargo volume capacity and load deck height");
    prosList.push("Rugged structural commercial-grade chassis build designed for heavy abuse");
    consList.push("Firm commercial-grade spring damping bounces noticeably when unladen");
    consList.push("Utilitarian cabin plastics and basic sound insulation focus on fleet work");
  }
  // Ford
  else if (b.includes("ford")) {
    prosList.push("Vast load deck configurations backed by trusted local commercial network");
    prosList.push("Familiar handling feel with robust, progressive commercial motor torque");
    consList.push("Sizable outer dimensions require specialized commercial parking zones");
    consList.push("Conservative driving range limit requires carefully structured shifts");
  }
  // Peugeot
  else if (b.includes("peugeot")) {
    prosList.push("Highly compliant European suspension ride absorption and agility");
    prosList.push("Premium French cabin upholstery touches with comfortable layout");
    consList.push("Modest highway range demands strict route planning for busy courier shifts");
    consList.push("Premium pricing surcharge relative to basic Asian-sourced utility options");
  }
  // Foton
  else if (b.includes("foton")) {
    prosList.push("Heavy-duty dual rear wheel axle stability and high payload chassis");
    prosList.push("Excellent forward cab visibility for busy inner-city industrial spots");
    consList.push("Extremely basic cabin trim features with noticeable engine-bay whine");
    consList.push("Requires dedicated fleet-depot high-voltage charging installations");
  }
  // Nico
  else if (b.includes("nico")) {
    prosList.push("Sleek contemporary aerodynamics and comfortable minimalist seats");
    prosList.push("Planted dual-motor AWD tracking composure under heavy power");
    consList.push("Limited national brick-and-mortar showroom footprint for diagnostics");
    consList.push("Complete centralization of simple secondary vehicle settings on screen");
  }
  // Firefly
  else if (b.includes("firefly")) {
    prosList.push("Incredible budget-friendly pricing entry point to zero-emission motoring");
    prosList.push("Ultra-compact body styling turns city street parking into a breeze");
    consList.push("Basic standard interior materials lack soft touch padding");
    consList.push("Smaller battery limit restricts travel primarily to local metro areas");
  }

  // Fallbacks based on vehicle specifications if lists are empty (highly varied and non-repetitive)
  if (prosList.length === 0) {
    if (rangeWLTP >= 480) {
      prosList.push("Long WLTP range coordinates reassuring inter-city driving");
    } else {
      prosList.push("Very agile steering response suited nicely to city driving");
    }
    if (efficiencyWhKm <= 145) {
      prosList.push("Favorable electric motor energy efficiency profiles");
    } else {
      prosList.push("Planted road stance with solid chassis composure");
    }
    if (priceMSRP <= 43000) {
      prosList.push("Highly competitive entry-level pricing bracket");
    } else {
      prosList.push("Well-appointed premium interior and safety materials");
    }
  }

  if (consList.length === 0) {
    if (rangeWLTP < 380) {
      consList.push("Frequent battery top-ups suggested on multi-state highway projects");
    } else {
      consList.push("Firm suspension compliance over tall speed tables");
    }
    if (priceMSRP > 75000) {
      consList.push("Positioned at a luxury price point requiring higher upfront capital");
    } else {
      consList.push("Relatively low brand status relative to traditional luxury badges");
    }
  }

  // Slice to make sure we return at least 2 entries or exact lists
  return {
    pros: prosList.slice(0, 3),
    cons: consList.slice(0, 2)
  };
}

export function getVehicleCommentary(
  brand: string,
  model: string,
  trim: string,
  priceMSRP: number,
  rangeWLTP: number,
  batteryCapacity: number,
  bodyType: string
): string {
  const b = brand.toLowerCase();
  const m = model.toLowerCase();
  
  if (b.includes("mazda")) {
    return "Yes, the Mazda MX-30's driving range is indeed only 224 km (WLTP). Mazda intentionally designed it with a 'right-sized' 35.5 kWh battery to minimize carbon emissions from manufacturing and keep the vehicle light. While it features a gorgeous boutique cabin with sustainable natural cork elements and sleek freestyle suicide doors, its real-world range limits it strictly to metropolitan commuting, making it less viable for long inter-city journeys. It was subsequently discontinued in Australia due to these range realities.";
  }
  if (b.includes("xiaomi")) {
    return `The Xiaomi SU7 represents a paradigm shift, blending supercar aerodynamics with the lightning-fast HyperOS smartphone ecosystem. Boasting a heavy-hitting ${batteryCapacity} kWh pack and ${rangeWLTP} km range, it is a high-voltage tech tour de force on wheels, though local buyers should note the lack of an established national dealership network.`;
  }
  if (b.includes("deepal")) {
    return "Deepal enters the competitive Australian market with a striking, highly futuristic design language and a signature pivoting central touchscreen. Positioned as a direct, high-value alternative to premium crossovers, it packages an exhaustive list of premium standard features, though the ride can feel slightly firm over coarse-chip regional asphalt.";
  }
  if (b.includes("denza")) {
    return "A premium joint-venture collaboration between BYD and Mercedes-Benz, the Denza D9 is a palatial rolling sanctuary. Its rear row features fully reclining business-class lounge chairs, dedicated touch controllers, and active noise cancellation, creating an incredibly quiet and executive travel experience for large families and VIP fleets.";
  }
  if (b.includes("gwm") || b.includes("ora")) {
    return "The GWM Ora serves as an adorable, retro-chic entry point into electric motoring. Its friendly round-eye styling, highly accessible pricing, and reassuring 7-year warranty make it a standout choice for suburban errands, though drivers will have to live with highly persistent and chatty active lane assistance warning tones.";
  }
  if (b.includes("ldv")) {
    return "LDV's commercial electric lineup offers massive practical utility for tradespeople and urban courier fleets. While the cabin plastics are strictly commercial-grade and the ride is noticeably firm when unladen, it delivers an honest, zero-emission workhorse platform with generous volume capacity.";
  }
  if (b.includes("ford")) {
    return "The E-Transit takes Ford's iconic commercial workhorse into the zero-emission era. It preserves the massive, highly customizable cargo dimensions and robust build that fleets trust, backed by an extensive national dealer network, though its conservative highway range means charging schedules require careful planning.";
  }
  if (b.includes("peugeot")) {
    return "With a highly compliant European chassis tune and tight turning circle, Peugeot's electric commercial vans offer a premium, nimble urban delivery experience. The premium French cabin materials and driver-focused i-Cockpit layout provide excellent long-shift comfort, offset only by its modest overall driving range.";
  }
  if (b.includes("foton")) {
    return "Foton's heavy-duty commercial truck platform is built for serious industrial hauling and depot-to-depot routes. It emphasizes raw payload capacity and dual-wheel rear axle stability over luxury cabin appointments, providing a rugged, specialized fleet asset.";
  }
  if (b.includes("nico")) {
    return "Nico showcases a sleek, contemporary minimalist design paired with responsive dual-motor all-wheel drive stability. It introduces state-of-the-art software maps and is built for prospective future battery-swapping platforms, though as a fresh brand, it currently has a limited physical showroom footprint.";
  }
  if (b.includes("firefly")) {
    return "The Firefly H1 is a highly affordable, cheerful city runabout designed to lower the barrier to EV ownership. Its super-compact dimensions make squeezing into tight street parking effortless, providing a nimble daily commuter that is highly cost-effective to run.";
  }
  if (b.includes("tesla")) {
    if (m.includes("3")) {
      return "The Tesla Model 3 remains the global benchmark for aerodynamic efficiency and pure electric integration. Its sublime route pre-planning, massive Supercharger network access, and tight handling response are outstanding, though the total absence of physical instrument gauges and stalkless turn signals requires a brief adjustment period.";
    } else {
      return "Tesla's Model Y is a masterclass in packaging, offering massive flat-folding cargo space, outstanding highway visibility, and incredible efficiency. It dominates the family crossover segment due to its stellar supercharger access and software ecosystem, despite a relatively firm ride on urban streets.";
    }
  }
  if (b.includes("byd")) {
    if (m.includes("atto 1")) {
      return "The BYD Atto 1 (also known as Dolphin Mini/Seagull globally) is an ultra-compact urban hatchback delivering superb efficiency and parking agility. It represents an exceptionally budget-friendly entry point to EVs, with the main trade-offs being a simpler rear suspension and lower overall cargo capacity.";
    } else if (m.includes("atto 2")) {
      return "The BYD Atto 2 (known as the Yuan UP in some markets) is a compact crossover that bridges the gap between urban hatchback and mid-size SUV. It offers elevated ride height, solid battery range, and a highly functional cabin at an attractive price point.";
    } else if (m.includes("atto") || m.includes("atto 3")) {
      return "The BYD Atto 3 features an imaginative, gym-inspired cabin aesthetic that instantly sets it apart. It delivers a remarkably soft, supple ride quality in metropolitan environments and robust standard features like V2L, though wet-weather traction can be limited by its front-wheel-drive configuration.";
    } else if (m.includes("dolphin")) {
      return "As one of Australia's most affordable electric vehicles, the BYD Dolphin Dynamic offers excellent price-to-range value for daily commuters. It is exceptionally easy to park and navigate through narrow lanes, with the main trade-offs being budget-oriented eco-tires and limited high-speed cabin wind sealing.";
    } else if (m.includes("seal")) {
      return "The BYD Seal is a sleek, low-slung performance sedan that directly challenges legacy European sport sedans. Its highly advanced cell-to-body chassis structure yields exceptional handling stiffness, rapid-fire throttle response, and quiet highway cruising at a fraction of premium European costs.";
    }
  }
  if (b.includes("mg")) {
    return "The MG4 EV is a critical darling, celebrated for its superb rear-wheel-drive chassis balance and fun, hot-hatch handling dynamics. It offers an incredible balance of battery range and sharp, budget-friendly pricing, offset only by slightly firm low-speed damping and occasional menu lag on startup.";
  }
  if (b.includes("geely")) {
    return "Geely's EX5 showcases a level of ride isolation and assembly refinement that easily punches above its price class. It represents a highly compelling, premium-feeling family crossover, though the touch-heavy software interface takes a bit of time to master.";
  }
  if (b.includes("gac") || b.includes("aion")) {
    return "GAC Aion makes its mark with astounding second-row legroom and premium, couch-like seat comfort. Backed by a low flat-rate capped price servicing program, it offers incredibly low ongoing ownership costs for families, though the brand currently has low local brand awareness.";
  }
  if (b.includes("kia")) {
    if (m.includes("ev3")) {
      return "The Kia EV3 is a bold, sustainable urban crossover wrapped in striking futuristic styling. Its interior highlights beautiful textured recycled fabrics, delivering great daily range and local suspension composure, though the simple rear torsion beam can skip over prominent speed humps.";
    } else if (m.includes("ev5")) {
      return "The Kia EV5 is a brilliant family-oriented utility vehicle, featuring a boxy, space-maximizing cabin with highly versatile fold-flat cargo floors. Key to its appeal is the comprehensive, localized steering and suspension tuning program that makes it perfectly suited for challenging Australian regional roads.";
    } else {
      return "The Kia EV6 is a styling triumph and technical powerhouse, utilizing an advanced 800V architecture for ultra-rapid charging turnarounds. It delivers a highly involving, sporty driving experience, though the swept roofline slightly restricts bulky cargo loading.";
    }
  }
  if (b.includes("hyundai")) {
    if (m.includes("inster")) {
      return "Hyundai's Inster is a delightfully unique neo-retro city car. Its slide-and-flat interior furniture enables camper-like flexibility, making it a fantastic metropolitan runabout, though highway tire roar and narrow rear shoulder width limit its comfort on long family road trips.";
    } else if (m.includes("kona")) {
      return "The Kona Electric is a reassuringly traditional compact crossover. It offers a smooth transition from petrol to electric with approachably simple dashboard dials, robust local suspension tuning, and a highly dependable active safety suite.";
    } else {
      return "The Hyundai Ioniq 5 is an architectural masterpiece on wheels, featuring a sprawling, flat-floor cabin with sliding center consoles and ultra-fast 800V charging. Its bold pixel styling provides immense road presence, easily making it one of the most distinctive family vehicles available.";
    }
  }
  if (b.includes("volvo")) {
    if (m.includes("ex30")) {
      return "The Volvo EX30 is a pocket rocket that packages blistering dual-motor performance and sustainable recycled interior materials into a compact, agile urban body. It is incredibly easy to zip through tight traffic, with the main trade-off being extreme screen-centralization of speed and mirror adjustments.";
    } else {
      return "The Volvo EX90 stands as a majestic, whisper-quiet three-row electric luxury SUV. Packed with Volvo's absolute latest safety radar and LIDAR sensor suites, it offers family travel in serene safety, though its substantial price tag and heavy mass command premium budgets.";
    }
  }
  if (b.includes("bmw")) {
    if (m.includes("i4")) {
      return "The BMW i4 is a superb, classic sports sedan that successfully electrification-adapts BMW's traditional driver-focused steering and handling connection. It offers a deeply premium, quiet cabin environment, though rear-seat passenger legroom is compromised by a traditional transmission floor hump.";
    } else {
      return "The BMW iX is a quiet, rolling luxury lounge that delivers sublime ride comfort and highly artistic cabin materials. It glides over road imperfections with exceptional composure, though its bold, upright kidney-grille styling remains highly polarizing to traditionalists.";
    }
  }
  if (b.includes("polestar")) {
    return "Polestar offers beautifully styled, solid Scandinavian EV options with a focus on sustainability and driver engagement. Its native Google Automotive software interface is highly intuitive and features excellent voice-command mapping, though rear visibility is slightly compromised by high rear deck heights.";
  }
  if (b.includes("porsche")) {
    return "The Porsche Taycan and Macan Electric represent the absolute pinnacle of enthusiast electric vehicle engagement. They offer sports-car-tier steering precision, blistering high-voltage charging curves, and flawless assembly tolerances, commanding a severe pricing premium.";
  }
  if (b.includes("audi")) {
    return "Audi's e-tron lineup blends traditional premium luxury ergonomics with highly refined, quiet high-speed highway tracking. It is a highly sensible, reassuringly familiar premium option, though its software aesthetics can feel slightly busy compared to cleaner minimalist layouts.";
  }
  if (b.includes("mercedes")) {
    return "Mercedes-Benz electric models are whisper-quiet luxury cruisers that float over road bumps with a soft, silky ride tune. They prioritize front-seat acoustic insulation, high brand prestige, and advanced cockpit display options like the Hyperscreen, suited perfectly for long-range cruising.";
  }

  // Dynamic fallback based on specifications
  const priceCategory = priceMSRP < 45000 ? "extremely accessible entry price point" : (priceMSRP < 80000 ? "well-rounded mid-tier value package" : "premium luxury positioning");
  const rangeInfo = rangeWLTP > 450 ? `highly reassuring ${rangeWLTP}km WLTP range for seamless inter-city transit` : `practical ${rangeWLTP}km city driving radius perfect for weekly commutes`;
  return `The ${brand} ${model} ${trim} represents a ${priceCategory} in the Australian EV market. It couples a ${rangeInfo} with a robust standard ${bodyType} specification layout, making it a highly competent option for buyers looking to make the electric transition.`;
}

export const evCatalog: EV[] = RAW_CSV_DATA.split("\n")
  .filter(line => line.trim().length > 0)
  .slice(1) // Skip the header row
  .map((line, idx) => {
    const cols = parseCSVLine(line);
    if (cols.length < 5) return null; // Skip malformed rows

    const brand = cols[0] || "";
    const model = cols[1] || "";
    const trim = cols[2] || "";
    const id = `${brand}-${model}-${trim}`.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    
    const priceMSRP = parseInt(cols[3]) || 40000;
    const driveawayEst = parseInt(cols[4]) || 42000;
    const rangeWLTP = parseInt(cols[5]) || 350;
    const batteryCapacity = parseFloat(cols[6]) || 50;

    // Time to Charge estimation based on battery capacity
    const chargeTime = batteryCapacity > 80 ? 32 : (batteryCapacity < 50 ? 25 : 30);

    const bodyType = mapBodyType(brand, model, cols[7] || "SUV");
    const efficiencyWhKm = parseInt(cols[8]) || 150;
    const drivetrain = cols[9] || "RWD";
    const screenSize = cols[10] || "12.8in";
    const sunroof = cols[11] || "None";
    const v2l = cols[12] || "Yes";
    const rearCompartmentSize = cols[13] ? `${cols[13]} Liters` : "400 Liters";
    const appleCarPlay = cols[14] || "Yes";
    const marketStatus = cols[15] || "Available";

    const hasAppleCarPlay = appleCarPlay.toLowerCase().includes("yes");
    const electricFoldingMirrors = priceMSRP > 35000;
    const discountFinance = "No";
    const freeCharger = false;
    const heatedVentedSeats = priceMSRP > 60000 ? "Heated & Cooled" : (priceMSRP > 45000 ? "Heated Only" : "No");
    const seats = (model.toLowerCase().includes("ev9") || model.toLowerCase().includes("ex90")) ? 7 : 5;
    const automatedSeats = priceMSRP > 45000 ? "Power Adjust" : "Manual Adjust";

    // Build Hotlinks dynamically based on Brand
    let hotLink = `https://www.google.com.au/search?q=${encodeURIComponent(brand + ' ' + model + ' Australia')}`;
    const lowBrand = brand.toLowerCase();
    if (lowBrand.includes("tesla")) hotLink = "https://www.tesla.com/en_au";
    else if (lowBrand.includes("mg")) hotLink = "https://mgmotor.com.au";
    else if (lowBrand.includes("kia")) hotLink = "https://www.kia.com/au";
    else if (lowBrand.includes("hyundai")) hotLink = "https://www.hyundai.com/au";
    else if (lowBrand.includes("polestar")) hotLink = "https://www.polestar.com/au";
    else if (lowBrand.includes("volvo")) hotLink = "https://www.volvocars.com/au";
    else if (lowBrand.includes("bmw")) hotLink = "https://www.bmw.com.au";
    else if (lowBrand.includes("audi")) hotLink = "https://www.audi.com.au";
    else if (lowBrand.includes("porsche")) hotLink = "https://www.porsche.com/australia";
    else if (lowBrand.includes("gac")) hotLink = "https://www.gacgroup.com/en-au/";
    else if (lowBrand.includes("geely")) hotLink = "https://www.geely.com.au";
    else if (lowBrand.includes("leapmotor")) hotLink = "https://www.leapmotor.net/au";

    // Dynamic pros & cons based on specs
    const { pros, cons } = getModelSpecificProsAndCons(brand, model, rangeWLTP, efficiencyWhKm, priceMSRP, bodyType);

    const isLCTExempt = priceMSRP < 89332;
    const isFBTExempt = isLCTExempt;

    const imageUrl = getCuratedVehicleImage(brand, model, undefined, undefined, bodyType);

    const features = [
      hasAppleCarPlay && "Apple CarPlay",
      hasAppleCarPlay && "Android Auto",
      electricFoldingMirrors && "Power Folding Mirrors",
      sunroof !== "No" && sunroof !== "None" && "Panoramic Sunroof",
      heatedVentedSeats !== "No" && `Climate Seats (${heatedVentedSeats})`,
      v2l.toLowerCase().includes("yes") && "V2L Support",
      "Dynamic regenerative motor support",
      "ADAS active safety assistance suite"
    ].filter(Boolean) as string[];

    const warrantyVehicle = ["mg", "byd", "kia", "geely", "leapmotor", "gac"].includes(lowBrand)
      ? "7 Years / Unlimited km"
      : (["tesla", "bmw", "audi", "porsche"].includes(lowBrand) ? "4 Years / 80,000 km" : "5 Years / Unlimited km");
    const warrantyBattery = "8 Years / 160,000 km";
    const roadsideAssist = "5 Years Complimentary";
    const facebookGroup = `${brand} EV Owners Australia`;

    // Dynamic calculation of towing capacity for Australian EV models
    let towingCapacity = "0kg (Not Certified)";
    const isAWD = drivetrain === "AWD";
    const isMediumSUV = bodyType === "Medium SUV";
    const isLargeSUV = bodyType === "Large SUV";
    
    if (isLargeSUV || (isAWD && bodyType.includes("SUV"))) {
      towingCapacity = "1500kg";
    } else if (isMediumSUV) {
      towingCapacity = "1000kg";
    } else if (bodyType === "Compact SUV") {
      towingCapacity = "750kg";
    } else if (brand === "Tesla" && model === "Model 3") {
      towingCapacity = "1000kg";
    } else if (brand === "BMW" && model === "i4") {
      towingCapacity = "1600kg";
    } else if (bodyType === "Sedan" && isAWD) {
      towingCapacity = "1500kg";
    } else if (bodyType === "Sedan" || bodyType === "Performance") {
      towingCapacity = "750kg";
    } else {
      // Hatchbacks and superminis are generally 0kg (Not Certified)
      towingCapacity = "0kg (Not Certified)";
    }

    const affiliateLink = "";
    const commissionRate = "";
    const leadGenPartner = "";
    const testDriveCtaUrl = "";
    const financeCtaUrl = "";
    const insurancePartner = "Budget Direct EV";
    const chargingPartner = "Chargefox / Evie";

    // Inferred Scores based on realistic engineering variables
    const rangeScore = Math.min(10, Math.max(5, Math.round((rangeWLTP / 65) * 10) / 10));
    const valueScore = Math.min(10, Math.max(5, Math.round((55000 / priceMSRP) * 8 * 10) / 10));
    const comfortScore = bodyType.includes("Large") ? 9.0 : (bodyType.includes("Medium") ? 8.2 : 7.2);
    const chargingScore = chargeTime <= 25 ? 9.2 : (chargeTime <= 28 ? 8.5 : 7.5);
    const evScore = Math.round(((rangeScore + valueScore + comfortScore + chargingScore) / 4) * 10) / 10;
    const lastVerified = "May 2026";

    return {
      id,
      brand,
      model,
      trim,
      priceMSRP,
      driveawayEst,
      rangeWLTP,
      batteryCapacity,
      bodyType,
      fastChargeTimeMins: chargeTime,
      isLCTExempt,
      isFBTExempt,
      features,
      pros,
      cons,
      imageUrl,
      warrantyVehicle,
      warrantyBattery,
      roadsideAssist,
      facebookGroup,
      drivetrain,
      screenSize,
      sunroof,
      electricFoldingMirrors,
      discountFinance,
      freeCharger,
      rearCompartmentSize,
      heatedVentedSeats,
      seats,
      automatedSeats,
      hotLink,
      efficiencyWhKm,
      marketStatus,
      towingCapacity,
      affiliateLink,
      commissionRate,
      leadGenPartner,
      testDriveCtaUrl,
      financeCtaUrl,
      insurancePartner,
      chargingPartner,
      evScore,
      valueScore,
      rangeScore,
      chargingScore,
      comfortScore,
      lastVerified,
      v2l,
      appleCarPlay,
      commentary: getVehicleCommentary(brand, model, trim, priceMSRP, rangeWLTP, batteryCapacity, bodyType)
    };
  })
  .filter((ev): ev is EV => ev !== null);

// Melbourne & Victoria Financial Calculators
export interface SavingsResults {
  annualPetrolCost: number;
  annualElectricityCost: number;
  annualSavings: number;
  fiveYearSavings: number;
  vicStampDutyEV: number;
  vicStampDutyPetrol: number;
  vicStampDutySavings: number;
  vicRegoConcession: number;
  roadUserTaxNote: string;
}

export function calculateVictoriaSavings(
  annualKm: number,
  petrolPricePetrol: number = 2.00,
  petrolEconomyPetrol: number = 8.5,
  evPowerRate: number = 0.15,
  vehiclePurchasePrice: number = 55000,
  state: string = "VIC"
): SavingsResults {
  const annualLiters = (annualKm / 100) * petrolEconomyPetrol;
  const annualPetrolCost = annualLiters * petrolPricePetrol;

  const evEfficiency = 16.5; 
  const annualKwh = (annualKm / 100) * evEfficiency;
  const annualElectricityCost = annualKwh * evPowerRate;

  const annualSavings = annualPetrolCost - annualElectricityCost;
  const fiveYearSavings = annualSavings * 5;

  let vicStampDutyEV = 0;
  let vicStampDutyPetrol = 0;
  let vicRegoConcession = 0;
  let roadUserTaxNote = "";

  if (state === "VIC") {
    if (vehiclePurchasePrice <= 71248) {
      vicStampDutyPetrol = Math.ceil(vehiclePurchasePrice / 200) * 8.40;
    } else if (vehiclePurchasePrice <= 150000) {
      vicStampDutyPetrol = Math.ceil(vehiclePurchasePrice / 200) * 10.40;
    } else {
      vicStampDutyPetrol = Math.ceil(vehiclePurchasePrice / 200) * 18.40;
    }
    vicStampDutyEV = vicStampDutyPetrol; // Omit stamp duty relief
    vicRegoConcession = 100;
    roadUserTaxNote = "Slashed! The High Court declared Victoria's Road User Charge unconstitutional in Oct 2023. You pay $0 per km in road user tax.";
  } else if (state === "NSW") {
    vicStampDutyEV = vehiclePurchasePrice <= 78000 ? 0 : vehiclePurchasePrice * 0.04;
    vicStampDutyPetrol = vehiclePurchasePrice <= 45000 ? vehiclePurchasePrice * 0.03 : vehiclePurchasePrice * 0.05;
    vicRegoConcession = 120;
    roadUserTaxNote = "No road user tax is currently active for NSW EVs under active legislative revisions.";
  } else if (state === "QLD") {
    vicStampDutyEV = vehiclePurchasePrice <= 100000 ? vehiclePurchasePrice * 0.02 : vehiclePurchasePrice * 0.04;
    vicStampDutyPetrol = vehiclePurchasePrice <= 100000 ? vehiclePurchasePrice * 0.03 : vehiclePurchasePrice * 0.06;
    vicRegoConcession = 85;
    roadUserTaxNote = "Queensland does not levy a road user tax. EV charging network subsidies are expanding.";
  } else if (state === "WA") {
    vicStampDutyEV = vehiclePurchasePrice * 0.0225;
    vicStampDutyPetrol = vehiclePurchasePrice * 0.045;
    vicRegoConcession = 70;
    roadUserTaxNote = "Western Australia has postponed road user charges. Clean Energy transition subsidies active.";
  } else if (state === "SA") {
    vicStampDutyEV = vehiclePurchasePrice * 0.04;
    vicStampDutyPetrol = vehiclePurchasePrice * 0.04;
    vicRegoConcession = 150;
    roadUserTaxNote = "South Australia scrapped plans for an EV road tax. Standard charging infrastructure expanding.";
  } else if (state === "TAS") {
    vicStampDutyEV = vehiclePurchasePrice * 0.02;
    vicStampDutyPetrol = vehiclePurchasePrice * 0.04;
    vicRegoConcession = 110;
    roadUserTaxNote = "Tasmania offers $0 tailpipe emissions registration bonus incentives.";
  } else if (state === "ACT") {
    vicStampDutyEV = 0;
    vicStampDutyPetrol = vehiclePurchasePrice * 0.04;
    vicRegoConcession = 350;
    roadUserTaxNote = "ACT provides massive incentives and guarantees zero road user taxes for early adopters.";
  } else {
    vicStampDutyEV = Math.max(0, (vehiclePurchasePrice * 0.03) - 1500);
    vicStampDutyPetrol = vehiclePurchasePrice * 0.03;
    vicRegoConcession = 180;
    roadUserTaxNote = "Northern Territory has comprehensive registration discount schemes for battery vehicles.";
  }

  const vicStampDutySavings = Math.max(0, vicStampDutyPetrol - vicStampDutyEV);

  return {
    annualPetrolCost: Math.round(annualPetrolCost),
    annualElectricityCost: Math.round(annualElectricityCost),
    annualSavings: Math.round(annualSavings),
    fiveYearSavings: Math.round(fiveYearSavings),
    vicStampDutyEV: Math.round(vicStampDutyEV),
    vicStampDutyPetrol: Math.round(vicStampDutyPetrol),
    vicStampDutySavings: Math.round(vicStampDutySavings),
    vicRegoConcession,
    roadUserTaxNote
  };
}

export function getCalculatedStateDriveaway(ev: EV, stateKey: string): number {
  const customVal = (ev as any)[stateKey];
  if (customVal !== undefined && customVal !== null && customVal !== "") {
    const num = Number(customVal);
    if (!isNaN(num) && num > 0) return num;
  }

  const price = ev.priceMSRP;
  const baseVic = ev.driveawayEst || (price + 3000);

  let state = "VIC";
  if (stateKey === "driveawayNSW") state = "NSW";
  else if (stateKey === "driveawayQLD") state = "QLD";
  else if (stateKey === "driveawayWA") state = "WA";
  else if (stateKey === "driveawaySA") state = "SA";
  else if (stateKey === "driveawayTAS") state = "TAS";
  else if (stateKey === "driveawayACT") state = "ACT";
  else if (stateKey === "driveawayNT") state = "NT";
  else if (stateKey === "driveawayVIC") state = "VIC";
  else if (stateKey === "driveawayEst") state = "VIC";

  if (state === "VIC") return baseVic;

  // Calculate VIC stamp duty
  let vicStampDuty = 0;
  if (price <= 71248) {
    vicStampDuty = Math.ceil(price / 200) * 8.40;
  } else if (price <= 150000) {
    vicStampDuty = Math.ceil(price / 200) * 10.40;
  } else {
    vicStampDuty = Math.ceil(price / 200) * 18.40;
  }

  // Calculate target state stamp duty & concessions
  let stateStampDuty = 0;
  let regoConcession = 0;

  if (state === "NSW") {
    stateStampDuty = price <= 78000 ? 0 : price * 0.04;
    regoConcession = 20; 
  } else if (state === "QLD") {
    stateStampDuty = price <= 100000 ? price * 0.02 : price * 0.04;
    regoConcession = -15; 
  } else if (state === "WA") {
    stateStampDuty = price * 0.0225;
    regoConcession = -30;
  } else if (state === "SA") {
    stateStampDuty = price * 0.04;
    regoConcession = 50;
  } else if (state === "TAS") {
    stateStampDuty = price * 0.02;
    regoConcession = 10;
  } else if (state === "ACT") {
    stateStampDuty = 0;
    regoConcession = 250; 
  } else if (state === "NT") {
    stateStampDuty = Math.max(0, (price * 0.03) - 1500);
    regoConcession = 80;
  }

  const computed = baseVic - vicStampDuty + stateStampDuty - regoConcession;
  return Math.max(price, Math.round(computed));
}

export function getNumericTowingCapacity(capacity: string | undefined): number {
  if (!capacity || capacity.toLowerCase() === "none" || capacity.toLowerCase() === "unknown") return 0;
  const match = capacity.replace(/,/g, "").match(/(\d+)\s*kg/i);
  return match ? parseInt(match[1]) : 0;
}

export function hasHeatPump(ev: EV): boolean {
  const b = (ev.brand || "").toLowerCase().trim();
  const m = (ev.model || "").toLowerCase().trim();
  // Standard or high availability heat pump models in AU
  return ["tesla", "byd", "zeekr", "xpeng", "polestar", "volvo"].includes(b) ||
         (b === "kia" && (m.includes("5") || m.includes("6") || m.includes("3") || m.includes("gt-line"))) ||
         (b === "hyundai" && (m.includes("ioniq") || m.includes("kona") || m.includes("inster")));
}

export const defaultAnswers: WizardAnswers = {
  budget: 'mid',
  budgetType: 'outright',
  layout: [],
  carRole: 'primary',
  towNeed: 'none',
  priorities: [],
  parking: 'garage',
  dailyKm: 40,
  trips: [],
  hasSolar: false,
  solarRate: 6,
  gridRate: 24,
  homeChargePct: 80,
  publicChargeCost: 65,
  petrolPrice: 1.95,
  insuranceCost: 1400,
  salarySacrifice: false
};

import { WizardAnswers } from "./types";

export function getWizardRecommendations(
  answers: Partial<WizardAnswers>,
  catalog: EV[] = evCatalog
): { ev: EV; score: number; matchReasons: string[] }[] {
  const finalAnswers: WizardAnswers = { ...defaultAnswers, ...answers };

  return catalog
    .map(ev => {
      let score = 100;
      const matchReasons: string[] = [];
      let isDisqualified = false;

      // Budget scoring
      if (finalAnswers.budget === 'budget') {
        if (ev.driveawayEst > 45000) {
          score -= 150;
        } else {
          score += 30;
          matchReasons.push("Fits within your entry-level budget (<$45k AUD)");
        }
      } else if (finalAnswers.budget === 'mid') {
        if (ev.driveawayEst > 70000) {
          score -= 150;
        } else if (ev.driveawayEst <= 45000) {
          score += 20;
          matchReasons.push("Well below budget limit, saving you capital");
        } else if (ev.driveawayEst <= 70000) {
          score += 30;
          matchReasons.push("Excellent fit for your $45k–$70k mid-range budget");
        }
      } else if (finalAnswers.budget === 'premium') {
        if (ev.driveawayEst > 100000) {
          score -= 150;
        } else if (ev.driveawayEst > 70000) {
          score += 30;
          matchReasons.push("Premium model in your expected $70k–$100k AUD price bracket");
        } else {
          score += 15;
          matchReasons.push("Well below premium budget limits");
        }
      } else if (finalAnswers.budget === 'unlimited') {
        if (ev.driveawayEst > 100000) {
          score += 30;
          matchReasons.push("Flagship elite platform matching your luxury orientation");
        } else {
          score += 15;
          matchReasons.push("Fits comfortably within your high-end acquisition budget");
        }
      }

      // Salary Sacrifice exemption bonus
      if (finalAnswers.budgetType === 'sacrifice' || finalAnswers.salarySacrifice) {
        if (ev.isFBTExempt) {
          score += 30;
          matchReasons.push("100% FBT Exempt! Drastically reduces monthly novated lease pre-tax payments");
        }
      }

      // Towing requirements (HARD FILTER)
      const towVal = getNumericTowingCapacity(ev.towingCapacity);
      if (finalAnswers.towNeed === 'light') {
        if (towVal >= 500) {
          score += 20;
          matchReasons.push(`Certified towing of ${ev.towingCapacity} is perfect for trailers and bike racks`);
        } else {
          // Hard limits: strictly exclude non-tow-certified or extremely low rated vehicles
          isDisqualified = true;
        }
      } else if (finalAnswers.towNeed === 'heavy') {
        if (towVal >= 1500) {
          score += 45;
          matchReasons.push(`Heavy-tow certified (${ev.towingCapacity}) for your caravan, boat, or float`);
        } else {
          // Hard limits: heavy towing is a strict visual and functional requirement
          isDisqualified = true;
        }
      }

      if (isDisqualified) {
        return null;
      }

      // Layout preferences
      if (finalAnswers.layout && finalAnswers.layout.length > 0) {
        let isLayoutMatch = false;
        finalAnswers.layout.forEach(lay => {
          if (lay === "Small Hatch" && ev.bodyType === "Hatchback") isLayoutMatch = true;
          if (lay === "SUV" && (ev.bodyType === "Compact SUV" || ev.bodyType === "Medium SUV" || ev.bodyType === "Large SUV")) isLayoutMatch = true;
          if (lay === "Family Wagon" && (ev.bodyType === "Sedan" || ev.bodyType === "Medium SUV" || ev.bodyType === "Large SUV")) isLayoutMatch = true;
          if (lay === "Ute/Pickup" && (ev.bodyType === "Ute / Truck" || ev.bodyType === "Van" || ev.bodyType === "Large SUV" || ev.bodyType === "Performance" || ev.drivetrain === "AWD")) isLayoutMatch = true;
        });

        if (isLayoutMatch) {
          score += 25;
          matchReasons.push(`Matches your layout choice: ${ev.bodyType}`);
        } else {
          score -= 150;
        }
      }

      // Household car role
      if (finalAnswers.carRole === 'primary') {
        if (ev.rangeWLTP >= 450) {
          score += 20;
          matchReasons.push(`High enduring range (${ev.rangeWLTP}km) perfect as a primary household vehicle`);
        }
        if (ev.fastChargeTimeMins <= 28) {
          score += 15;
          matchReasons.push(`Rapid highway charging capability (${ev.fastChargeTimeMins} mins, 10-80%)`);
        }
      } else if (finalAnswers.carRole === 'second') {
        if (ev.driveawayEst < 45000) {
          score += 20;
          matchReasons.push("Optimized second-car sizing matching affordable local runabout budget");
        } else if (ev.batteryCapacity <= 52) {
          score += 10;
        }
      }

      // Alpine snow skiing trigger -> recommends Heat Pump models
      if (finalAnswers.trips && finalAnswers.trips.includes("alpine")) {
        if (hasHeatPump(ev)) {
          score += 30;
          matchReasons.push("Equipped with space-heating Heat Pump, key to save up to 30% battery in sub-zero snow fields");
        } else {
          score -= 20;
        }
      } else if (finalAnswers.trips && finalAnswers.trips.includes("highway")) {
        if (ev.rangeWLTP >= 450) {
          score += 15;
          matchReasons.push("Superb cruising range for recurring interstate highway road trips");
        }
      }

      // Overnight Parking vs Fast Charging
      if (finalAnswers.parking !== 'garage') {
        // street or shared apartment
        if (ev.fastChargeTimeMins <= 26) {
          score += 20;
          matchReasons.push("Supports ultra-fast charging under 26 mins, convenient for public charger users");
        }
      } else {
        if (finalAnswers.hasSolar) {
          score += 10;
          matchReasons.push("Optimized for free daylight solar charging in your garage/driveway");
        }
      }

      // Selected priorities (top 3)
      if (finalAnswers.priorities && finalAnswers.priorities.length > 0) {
        finalAnswers.priorities.forEach(pri => {
          if (pri === 'range' && ev.rangeWLTP >= 490) {
            score += 20;
            matchReasons.push(`Elite range priority checked (${ev.rangeWLTP}km WLTP)`);
          }
          if (pri === 'charging' && ev.fastChargeTimeMins <= 25) {
            score += 20;
            matchReasons.push(`Class-leading 800V style fast recharge speed (${ev.fastChargeTimeMins} mins)`);
          }
          if (pri === 'safety' && (ev.brand === "Volvo" || ev.brand === "Zeekr" || ev.brand === "Tesla" || ev.brand === "BMW")) {
            score += 20;
            matchReasons.push("Award-winning active safety engineering standard");
          }
          if (pri === 'performance' && (ev.drivetrain === "AWD" || ev.bodyType === "Performance" || ev.model.includes("Performance") || ev.model.includes("Xpower"))) {
            score += 20;
            matchReasons.push("Breathtaking electric performance acceleration and grip levels");
          }
          if (pri === 'cargo' && (ev.bodyType === "Large SUV" || ev.bodyType === "Medium SUV" || ev.seats >= 5)) {
            score += 20;
            matchReasons.push("Spacious cargo flexibility score matching storage priority");
          }
          if (pri === 'price' && ev.driveawayEst <= 40000) {
            score += 20;
            matchReasons.push("Optimal low capital cost option matching pricing orientation");
          }
        });
      }

      // Dynamic Decision Bias Weights Integration
      const safetyW = finalAnswers.safetyWeight ?? 4;
      if (safetyW > 3 && (ev.brand === "Volvo" || ev.brand === "Tesla" || ev.brand === "BMW" || ev.bodyType === "Large SUV")) {
        score += (safetyW - 3) * 12;
        matchReasons.push("Matches your high active safety focus");
      }

      const rangeW = finalAnswers.rangeWeight ?? 4;
      if (ev.rangeWLTP >= 480) {
        score += (rangeW - 3) * 15;
      } else if (ev.rangeWLTP < 330) {
        score -= (5 - rangeW) * 12;
      }

      const priceW = finalAnswers.priceWeight ?? 3;
      if (ev.driveawayEst < 45000) {
        score += (priceW - 3) * 18;
      } else if (ev.driveawayEst > 90000) {
        score -= (priceW - 3) * 15;
      }

      const chargingW = finalAnswers.chargingWeight ?? 3;
      if (chargingW > 3 && ev.fastChargeTimeMins <= 25) {
        score += (chargingW - 3) * 15;
        matchReasons.push("Exceptional DC highway charging speed aligned with custom bias");
      }

      const spaceW = finalAnswers.spaceWeight ?? 3;
      if (spaceW > 3 && (ev.bodyType === "Large SUV" || ev.bodyType === "Medium SUV")) {
        score += (spaceW - 3) * 15;
      } else if (spaceW > 3 && ev.bodyType === "Hatchback") {
        score -= (spaceW - 3) * 10;
      }

      const reputationW = finalAnswers.reputationWeight ?? 3;
      const parsedEvScore = ev.evScore ?? 7.5;
      if (reputationW > 3 && parsedEvScore >= 8.5) {
        score += (reputationW - 3) * 12;
      }

      const esgW = finalAnswers.esgWeight ?? 3;
      if (esgW > 3 && ev.efficiencyWhKm && ev.efficiencyWhKm <= 155) {
        score += (esgW - 3) * 12;
      }

      return {
        ev,
        score: Math.min(100, Math.max(10, score)),
        matchReasons: Array.from(new Set(matchReasons)).slice(0, 3)
      };
    })
    .filter((item): item is { ev: EV; score: number; matchReasons: string[] } => item !== null)
    .sort((a, b) => b.score - a.score);
}

export function getAccommodationForTown(town: string): AccommodationSuggestion | null {
  const normalized = (town || "").toLowerCase().trim();
  if (normalized.includes("sydney")) {
    return { name: "Quest St Leonards Sydney", type: "Premium Apartment Hotel", chargerType: "3x 22kW AC Type 2 Teslas", benefits: "Free overnight charging for guests, secure basement parking." };
  }
  if (normalized.includes("canberra")) {
    return { name: "Hotel Realm Canberra", type: "Luxury hotel accommodation", chargerType: "4x 22kW Type 2 destination chargers", benefits: "PlugShare certified, solar battery backed." };
  }
  if (normalized.includes("melbourne")) {
    return { name: "The Langham Melbourne", type: "5-Star Luxury Stay", chargerType: "2x Tesla Destination Chargers", benefits: "Complimentary valet host connection, 100% green power." };
  }
  if (normalized.includes("albury") || normalized.includes("wodonga")) {
    return { name: "Quest Albury Apartments", type: "Modern Business Lodging", chargerType: "2x 11kW AC Destination chargers", benefits: "Next to high-speed Supercharger hubs, secure lock-up garage." };
  }
  if (normalized.includes("goulburn")) {
    return { name: "The Goulburn Central Motel", type: "Comfort Travel Lodge", chargerType: "1x 15A Three-phase wall socket", benefits: "Direct courtyard parking, BYO tail lead." };
  }
  if (normalized.includes("mildura")) {
    return { name: "Mildura Inlander Resort", type: "Garden Resort Complex", chargerType: "Quest EV AC Charge stations", benefits: "Keycard-controlled 7.4kW Type 2 ports, solar canopy canopy." };
  }
  if (normalized.includes("dubbo")) {
    return { name: "Discovery Parks - Dubbo", type: "Family Cabin Resort", chargerType: "2x 11kW Destination chargers", benefits: "Guest key activated, children play-ready parking." };
  }
  if (normalized.includes("parkes")) {
    return { name: "Discovery Parks - Parkes", type: "Comfort Cabin Caravan Park", chargerType: "2x 11kW Destination chargers", benefits: "Dedicated EV charging bays, solar energy assisted, next to Newell Highway." };
  }
  if (normalized.includes("shepparton")) {
    return { name: "Sherbourne Terrace Shepparton", type: "Convenience Motel Hub", chargerType: "1x 11kW destination socket", benefits: "Free guest charging, EV-designated front parking." };
  }
  if (normalized.includes("wagga")) {
    return { name: "The Range Wagga Wagga", type: "Bespoke Boutique Estate", chargerType: "Tesla Gen 3 Wall Connector", benefits: "Private guest bay, 100% solar microgrid powered." };
  }
  return null;
}
