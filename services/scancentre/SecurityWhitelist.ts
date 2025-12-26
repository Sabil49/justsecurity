// services/scancentre/SecurityWhitelist.ts - FIXED VERSION
/**
 * Legitimate system app patterns by manufacturer
 */
const OEM_SYSTEM_PATTERNS = [
  // Xiaomi/MIUI/Redmi
  /^com\.miui\./i,
  /^com\.xiaomi\./i,
  /^com\.mi\./i,
  
  // Samsung/OneUI
  /^com\.samsung\./i,
  /^com\.sec\./i,
  
  // OnePlus/OxygenOS
  /^com\.oneplus\./i,
  /^net\.oneplus\./i,
  
  // Oppo/ColorOS
  /^com\.oppo\./i,
  /^com\.coloros\./i,
  
  // Vivo/FuntouchOS
  /^com\.vivo\./i,
  /^com\.bbk\./i,
  
  // Realme/RealmeUI
  /^com\.realme\./i,
  
  // Huawei/Honor/HarmonyOS
  /^com\.huawei\./i,
  /^com\.hihonor\./i,
  
  // Motorola
  /^com\.motorola\./i,
  
  // Nokia/HMD
  /^com\.evenwell\./i,
  /^com\.hmdglobal\./i,
  
  // ASUS
  /^com\.asus\./i,
  
  // LG
  /^com\.lge\./i,
  
  // Sony
  /^com\.sonymobile\./i,
  /^com\.sony\./i,
];

/**
 * Core Android system packages
 */
const CORE_ANDROID_PATTERNS = [
  /^com\.google\.android\.(gms|gsf|play|apps|packageinstaller|webview|inputmethod|ims|carrierconfig|dialer|deskclock|contacts|calendar|chrome|youtube|maps|documentsui)/i,
  /^android$/i,
  /^com\.android\.(settings|systemui|launcher|vending|phone|mms|contacts|providers\..+|server\..+)/i,
];

/**
 * Known legitimate third-party apps
 */
const VERIFIED_THIRD_PARTY = [
  // Social Media
  'com.whatsapp',
  'com.whatsapp.w4b',
  'com.facebook.katana',
  'com.facebook.lite',
  'com.instagram.android',
  'com.twitter.android',
  'com.snapchat.android',
  'com.linkedin.android',
  'com.reddit.frontpage',
  'com.zhiliaoapp.musically',
  'com.ss.android.ugc.trill',
  'com.pinterest',
  'com.tumblr',
  
  // Banking
  'com.Version1',
  'com.sbi.lotusintouch',
  'com.snapwork.hdfc',
  'com.infrasofttech.CentralBank',
  'com.axis.mobile',
  'net.one97.paytm',
  'com.phonepe.app',
  'com.google.android.apps.nbu.paisa.user',
  'com.csam.icici.bank.imobile',
  'com.bankofbaroda.mconnect',
  'com.idbi.mobilebanking',
  'com.rbl.mobank',
  'com.indusind.mobile',
  'com.konylabs.cbapp',
  'com.unionbank.ebanking',
  'com.mahindra.paysense',
  'com.mobikwik_new',
  
  // Communication
  'com.google.android.apps.messaging',
  'com.google.android.gm',
  'com.microsoft.office.outlook',
  'us.zoom.videomeetings',
  'com.skype.raider',
  'com.viber.voip',
  'com.telegram.messenger',
  'org.telegram.messenger',
  'com.discord',
  'com.slack',
  'com.microsoft.teams',
  
  // Productivity & Office
  'com.microsoft.office.word',
  'com.microsoft.office.excel',
  'com.microsoft.office.powerpoint',
  'com.google.android.apps.docs',
  'com.google.android.apps.docs.editors.sheets',
  'com.google.android.apps.docs.editors.slides',
  'com.adobe.reader',
  'cn.wps.moffice_eng',
  'cn.wps.xiaomi.abroad.lite',
  'com.evernote',
  'com.todoist',
  'com.notion.id',
  'com.microsoft.office.officehubrow',
  'com.dropbox.android',
  'com.google.android.apps.docs.oem',
  
  // Entertainment & Media
  'com.google.android.youtube',
  'com.google.android.youtube.tv',
  'com.netflix.mediaclient',
  'in.startv.hotstar',
  'com.spotify.music',
  'com.amazon.avod.thirdpartyclient',
  'com.disney.disneyplus',
  'tv.twitch.android.app',
  'com.soundcloud.android',
  'com.jio.media.jiobeats',
  'com.gaana',
  'com.wynk.music',
  'zee5.my.telecasting',
  'com.sonyliv',
  'com.mxtech.videoplayer.ad',
  
  // Video/Photo Editing
  'com.frontrow.vlog',
  'com.nexstreaming.app.kinemasterfree',
  'com.picsart.studio',
  'com.adobe.lrmobile',
  'com.lightricks.facetune',
  'com.vsco.cam',
  'com.instagram.layout',
  'com.niksoftware.snapseed',
  'videoeditor.videomaker.videoeditorforyoutube',
  'com.camerasideas.instashot',
  'com.cyberlink.powerdirector.DRA140225_01',
  
  // Shopping & E-commerce
  'com.amazon.mShop.android.shopping',
  'in.amazon.mShop.android.shopping',
  'com.flipkart.android',
  'com.myntra.android',
  'com.application.zomato',
  'in.swiggy.android',
  'com.meesho.supply',
  'com.ajio.consumer.android',
  'in.juspay.android',
  
  // Browsers
  'com.android.chrome',
  'org.mozilla.firefox',
  'com.opera.browser',
  'com.opera.mini.native',
  'com.brave.browser',
  'com.duckduckgo.mobile.android',
  'com.microsoft.emmx',
  'com.UCMobile.intl',
  
  // Security & Antivirus
  'com.antivirus',
  'com.s.antivirus',
  'com.avg.android.vpn',
  'com.avg.android.mobilesecurity',
  'com.avast.android.mobilesecurity',
  'com.avast.android.vpn',
  'com.bitdefender.security',
  'com.eset.ems2.gp',
  'com.lookout',
  'com.mcafee.mobile.security',
  'com.norton.antivirus',
  'com.kaspersky.security.cloud',
  'com.cleanmaster.mguard',
  'com.qihoo360.mobilesafe',
  
  // VPN Apps
  'com.nordvpn.android',
  'com.expressvpn.vpn',
  'net.hideman.android',
  'de.blinkt.openvpn',
  'com.surfshark.vpnclient.android',
  'com.cloudflare.onedotonedotonedotone',
  'com.protonvpn.android',
  
  // Keyboards & Input
  'com.facemoji.lite.xiaomi',
  'com.touchtype.swiftkey',
  'com.google.android.inputmethod.latin',
  'com.microsoft.swiftkey',
  'com.emoji.keyboard.touchpal',
  'com.typany.inputmethod',
  
  // Gaming
  'com.pubg.imobile',
  'com.pubg.newstate',
  'com.tencent.ig',
  'com.dts.freefireth',
  'com.dts.freefiremax',
  'com.supercell.clashofclans',
  'com.supercell.brawlstars',
  'com.supercell.clashroyale',
  'com.garena.game.codm',
  'com.mojang.minecraftpe',
  'com.epicgames.fortnite',
  'com.miHoYo.GenshinImpact',
  'com.riotgames.league.wildrift',
  'com.ea.gp.fifamobile',
  
  // Fitness & Health
  'com.google.android.apps.fitness',
  'com.samsung.android.app.health',
  'com.fitbit.FitbitMobile',
  'com.myfitnesspal.android',
  'com.nike.plusgps',
  'com.strava',
  'com.calm.android',
  'com.headspace.android',
  
  // Travel & Navigation
  'com.google.android.apps.maps',
  'com.ubercab',
  'com.ubercab.driver',
  'com.olacabs.customer',
  'com.booking',
  'com.airbnb.android',
  'com.makemytrip',
  'in.goibibo',
  'com.cleartrip.android',
  'com.irctc.passenger',
  
  // File Managers & Utilities
  'com.google.android.apps.nbu.files',
  'com.alphainventor.filemanager',
  'com.mi.android.globalFileexplorer',
  'com.asus.filemanager',
  'com.mixplorer',
  
  // News & Reading
  'com.google.android.apps.magazines',
  'flipboard.app',
  'com.linkedin.android.news',
  'com.eterno',
  'com.byjus.thelearningapp',
  
  // Weather
  'com.google.android.apps.weather',
  'com.accuweather.android',
  'com.weather.forecast',
  
  // Photography
  'com.google.android.apps.photos',
  'com.google.android.GoogleCamera',
  'net.sourceforge.opencamera',
  
  // Carriers & System Services
  'com.google.android.ims',
  'com.google.android.apps.carrier',
];

/**
 * Xiaomi partnerships and integrations
 */
const XIAOMI_PARTNERSHIPS = [
  /^cn\.wps\.xiaomi/i,
  /^com\.facemoji\..*\.xiaomi/i,
  /^com\.xiaomi\..*\.abroad/i,
  /^cn\.wps\.moffice/i,
];

/**
 * Legitimate system paths
 */
const LEGITIMATE_SYSTEM_PATHS = [
  '/system/app/',
  '/system/priv-app/',
  '/system/product/app/',
  '/system/product/priv-app/',
  '/vendor/app/',
  '/vendor/priv-app/',
  '/product/app/',
  '/product/priv-app/',
  '/system_ext/app/',
  '/system_ext/priv-app/',
  '/oem/app/',
  '/odm/app/',
];

export function isSystemPath(path: string): boolean {
  if (!path) return false;
  return LEGITIMATE_SYSTEM_PATHS.some(sysPath => path.includes(sysPath));
}

export function isOEMSystemApp(packageName: string): boolean {
  const lower = packageName.toLowerCase();
  
  if (OEM_SYSTEM_PATTERNS.some(pattern => pattern.test(lower))) {
    return true;
  }
  
  if (XIAOMI_PARTNERSHIPS.some(pattern => pattern.test(lower))) {
    return true;
  }
  
  return false;
}

export function isCoreAndroid(packageName: string): boolean {
  const lower = packageName.toLowerCase();
  return CORE_ANDROID_PATTERNS.some(pattern => pattern.test(lower));
}

export function isVerifiedThirdParty(packageName: string): boolean {
  if (!packageName) return false;
  
  const lower = packageName.toLowerCase();
  
  for (const pkg of VERIFIED_THIRD_PARTY) {
    if (lower === pkg.toLowerCase()) {
      return true;
    }
  }
  
  return false;
}

function isLikelyLegitimateSystemApp(packageName: string, path: string): boolean {
  const suspiciousIndicators = [
    /fake/i,
    /trojan/i,
    /malware/i,
    /virus/i,
    /payload/i,
    /hack/i,
    /crack/i,
    /mod$/i,
    /\d{8,}/,
  ];

  const lower = packageName.toLowerCase();
  
  if (suspiciousIndicators.some(pattern => pattern.test(lower))) {
    return false;
  }

  if (path.includes('/priv-app/')) {
    return true;
  }

  if (path.includes('/system/app/') || path.includes('/vendor/app/')) {
    const parts = packageName.split('.');
    if (parts.length >= 3) {
      return true;
    }
  }

  return true;
}

/**
 * ✅ FIXED: Improved logic flow and removed duplicate checks
 */
export function isLegitimate(packageName: string, path?: string): boolean {
  if (!packageName) return false;

  // Check 1: Core Android (highest priority)
  if (isCoreAndroid(packageName)) {
    console.log(`✅ Core Android: ${packageName}`);
    return true;
  }

  // Check 2: Verified third-party apps
  if (isVerifiedThirdParty(packageName)) {
    console.log(`✅ Verified Third-Party: ${packageName}`);
    return true;
  }

  // Check 3: OEM system apps
  if (isOEMSystemApp(packageName)) {
    console.log(`✅ OEM System App: ${packageName}`);
    return true;
  }

  // Check 4: System path analysis (only if not caught above)
  if (path && isSystemPath(path)) {
    const result = isLikelyLegitimateSystemApp(packageName, path);
    if (result) {
      console.log(`✅ Legitimate System App (path-based): ${packageName}`);
    }
    return result;
  }

  console.log(`❌ NOT WHITELISTED: ${packageName}`);
  return false;
}

export function shouldScan(packageName: string, path?: string): boolean {
  const untrustedPaths = [
    '/sdcard/',
    '/storage/emulated/',
    '/data/local/tmp/',
    '/cache/',
    'Download',
  ];

  if (path && untrustedPaths.some(p => path.includes(p))) {
    return true;
  }

  if (isLegitimate(packageName, path)) {
    return false;
  }

  return true;
}

/**
 * ✅ FIXED: Removed double-counting of scores
 */
export function getLegitimacyScore(packageName: string, path?: string): number {
  let score = 0;

  // Core Android gets maximum score
  if (isCoreAndroid(packageName)) {
    return 100;
  }

  // Verified third-party gets high score
  if (isVerifiedThirdParty(packageName)) {
    return 95;
  }

  // OEM system apps get a base score
  if (isOEMSystemApp(packageName)) {
    score = 70;
    
    // Bonus if also in system path
    if (path && isSystemPath(path)) {
      score += 20; // Total: 90
    }
    
    return Math.min(score, 100);
  }

  // System path gets moderate score
  if (path && isSystemPath(path)) {
    score = 60;
  }

  // Package structure bonus (only if not already scored high)
  if (score < 70) {
    const parts = packageName.split('.');
    if (parts.length >= 3 && parts.length <= 6) {
      score += 10;
    }

    if (/^(com|net|org|io)\.[a-z]+\.[a-z]+/i.test(packageName)) {
      score += 10;
    }
  }

  return Math.min(score, 100);
}

function detectManufacturer(packageName: string): string {
  const lower = packageName.toLowerCase();
  
  if (lower.startsWith('com.miui') || lower.startsWith('com.xiaomi')) return 'Xiaomi/MIUI';
  if (lower.startsWith('com.samsung') || lower.startsWith('com.sec')) return 'Samsung';
  if (lower.startsWith('com.oneplus')) return 'OnePlus';
  if (lower.startsWith('com.oppo') || lower.startsWith('com.coloros')) return 'Oppo';
  if (lower.startsWith('com.vivo') || lower.startsWith('com.bbk')) return 'Vivo';
  if (lower.startsWith('com.realme')) return 'Realme';
  if (lower.startsWith('com.huawei') || lower.startsWith('com.hihonor')) return 'Huawei/Honor';
  if (lower.startsWith('com.motorola')) return 'Motorola';
  if (lower.startsWith('com.asus')) return 'ASUS';
  if (lower.startsWith('com.lge')) return 'LG';
  if (lower.startsWith('com.sony')) return 'Sony';
  if (lower.includes('xiaomi') || lower.includes('wps')) return 'Xiaomi Partner';
  
  return 'Device manufacturer';
}

export function getLegitimacyReason(packageName: string, path?: string): string | null {
  if (isCoreAndroid(packageName)) {
    return 'Core Android system app';
  }

  if (isVerifiedThirdParty(packageName)) {
    return 'Verified popular app from trusted publisher';
  }

  if (isOEMSystemApp(packageName)) {
    const manufacturer = detectManufacturer(packageName);
    return `Official ${manufacturer} system app`;
  }

  if (path && isSystemPath(path)) {
    return 'Pre-installed system app';
  }

  return null;
}

export function hasValidPackageStructure(packageName: string): boolean {
  const parts = packageName.split('.');
  
  if (parts.length < 2 || parts.length > 8) {
    return false;
  }

  for (const part of parts) {
    if (!/^[a-zA-Z0-9_]+$/.test(part)) {
      return false;
    }
    
    if (part.length > 30) {
      return false;
    }
  }

  return true;
}