<p align="center">
  <img src="docs/icon.png" width="96" alt="Fanbox Translate icon">
</p>

<h1 align="center">Fanbox Translate</h1>

<p align="center">
  Use pixivFANBOX and pixiv in their <b>official English</b> while your profile stays <b>Japanese</b>,<br>
  so <b>pixivcoban</b> remains available as a payment method.
</p>

---

## Why

pixivcoban only appears as a payment method on pixivFANBOX when your pixiv profile is set to **Japanese** (language) and **Japan** (country/region). If you don't read Japanese, the whole site, payment pages included, becomes hard to use.

Fanbox Translate keeps your profile Japanese on pixiv's side and shows the interface in English **only in your browser**. On FANBOX and pixiv the text is pixiv's own official English, not machine translation. Pages without an official English version, like pixivcoban, are translated with a curated dictionary.

## See it in action

### 1. Pay with pixivcoban, in English

Your profile is Japanese, so FANBOX offers pixivcoban. The extension shows the whole page, payment methods included, in pixiv's official English.

<p align="center">
  <img src="docs/screenshot-payment.png" width="460" alt="FANBOX payment page in English with pixivcoban selected">
</p>

### 2. pixivcoban, finally readable

pixivcoban has no complete English version. The built-in dictionary translates what's missing: balance, breakdown, expiration and usage history.

<p align="center">
  <img src="docs/screenshot-coban.png" width="720" alt="pixivcoban balance page translated into English">
</p>

### 3. Your real profile stays Japanese

pixiv's settings are in English too, but the extension shows your **real** profile values and locks them, so you can't switch away from Japanese / Japan by mistake and lose pixivcoban.

<p align="center">
  <img src="docs/screenshot-settings.png" width="720" alt="pixiv settings in English, with language and region locked to Japanese and Japan">
</p>

## Features

- **Official English on pixivFANBOX**, including every creator page
- **Official English on pixiv.net**, settings included
- **Curated dictionary** for pixivcoban and other Japanese-only text
- **Profile protection**: prevents English from being saved as your profile language, and locks the language and country/region menus on pixiv settings
- **Warning** if your FANBOX profile language is ever no longer Japanese
- No account, no setup, no data collection

## Installation

Fanbox Translate is not on the Chrome Web Store: you install it manually. It takes a minute.

1. Go to the [**Releases**](https://github.com/simplychristv/fanbox-translate/releases) page and download the latest `Fanbox-Translate-vX.Y.Z.zip`.
2. Extract the ZIP. You get a folder called `Fanbox-Translate`. Keep it somewhere permanent: Chrome loads the extension from this folder, so deleting or moving it removes the extension.
3. Open Chrome and go to `chrome://extensions`.
4. Turn on **Developer mode** (top right).
5. Click **Load unpacked** and select the `Fanbox-Translate` folder.

Works in Chrome 111 or newer and in Chromium-based browsers (Edge, Brave, Opera, Vivaldi).

## Before you start

1. On **pixiv.net**, open your settings and set **Language: 日本語 (Japanese)** and **Country/Region: 日本 (Japan)**.
2. Open **pixivFANBOX**: it is now in English, and pixivcoban appears among the payment methods.

Do not change the language or country/region again while you want to pay with pixivcoban. With protection on, the extension locks those two menus for you.

## Settings

Click the extension icon to open the popup.

<p align="center">
  <img src="docs/popup.png" width="300" alt="Extension popup">
</p>

| Setting | What it does |
|---|---|
| **FANBOX: Official English** | Shows FANBOX with pixiv's English translations (recommended) |
| **FANBOX: Dictionary only** | Keeps FANBOX in Japanese and translates only known phrases |
| **FANBOX: Off** | FANBOX exactly as the site serves it |
| **pixiv.net in official English** | Same as above, for pixiv.net |
| **Translate other pixiv pages** | Dictionary translation on other pixiv sites |
| **Translate pixivcoban** | Dictionary translation on the pixivcoban pages |
| **Protect profile language & region** | Keeps your profile Japanese / Japan (recommended: leave it on) |

## Updating

Manually installed extensions don't update automatically. To update, download the new release, replace the contents of your `Fanbox-Translate` folder with the new files, then press the reload button on the extension in `chrome://extensions`. Your settings are kept.

## Privacy

Fanbox Translate collects **no data**. It has no analytics, no trackers and no servers, and it never sends anything anywhere. It runs only on `fanbox.cc` and `pixiv.net` and stores nothing but its own on/off settings, locally in your browser. The source code is all in this repository.

## FAQ

**Is my pixiv profile really still Japanese?**
Yes. The extension only changes what your browser displays. pixivcoban still showing up on FANBOX is the proof. If your profile language ever stops being Japanese, the extension shows a red warning on FANBOX.

**On pixiv settings, the language says "Japanese" and I can't change it. Why?**
That's the protection: it shows your real profile language and locks the menu so you can't change it by mistake. To change it on purpose, turn off "Protect profile language & region" in the popup first.

**Some text is still in Japanese.**
Images (like banners) can't be translated, and some text has no official English version. Please [open an issue](https://github.com/simplychristv/fanbox-translate/issues) with the Japanese text and the page where you found it.

**Chrome shows a warning about developer mode extensions.**
That's normal for any extension installed outside the Chrome Web Store.

## Disclaimer

Unofficial project. Not affiliated with or endorsed by pixiv Inc. pixiv, pixivFANBOX and pixivcoban are trademarks of pixiv Inc. Use at your own risk.

## License

[MIT](LICENSE) © [SimplyChris](https://github.com/simplychristv)
