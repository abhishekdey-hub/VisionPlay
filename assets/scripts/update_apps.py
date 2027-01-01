import datetime
import glob
import json
import os
import re
import urllib.error
import urllib.request

RELEASE_CACHE = {}
NEW_BADGE_DAYS = 14  # कितने दिनों तक 'New' बैज दिखेगा


def github_get(url):
    headers = {
        "User-Agent": "VisionPlay-AutoUpdater",
        "Accept": "application/vnd.github+json"
    }
    token = os.environ.get("GITHUB_TOKEN")
    if token:
        headers["Authorization"] = f"Bearer {token}"

    req = urllib.request.Request(url, headers=headers)
    with urllib.request.urlopen(req, timeout=15) as response:
        return json.loads(response.read().decode("utf-8"))


def get_latest_release(repo):
    if repo in RELEASE_CACHE:
        return RELEASE_CACHE[repo]

    latest_url = f"https://api.github.com/repos/{repo}/releases/latest"
    try:
        data = github_get(latest_url)
    except urllib.error.HTTPError as err:
        if err.code == 404:
            releases = github_get(f"https://api.github.com/repos/{repo}/releases?per_page=1")
            if not releases:
                raise
            data = releases[0]
        else:
            raise

    RELEASE_CACHE[repo] = data
    return data


def format_size(size_bytes):
    mb = round(size_bytes / (1024 * 1024))
    return f"{max(1, mb)} MB"


def find_matching_apk(assets, asset_match=None, exclude_words=None):
    for asset in assets:
        name = asset.get("name", "")
        lower_name = name.lower()
        if lower_name.endswith(".apk"):
            if asset_match and asset_match not in lower_name:
                continue
            if exclude_words and any(w in lower_name for w in exclude_words):
                continue
            return asset
    return None


def set_new_flag(block_lines, today_str):
    has_new = any(re.match(r'^  new:', l) for l in block_lines)
    has_date = any(re.match(r'^  added_date:', l) for l in block_lines)

    new_lines = []
    for l in block_lines:
        if re.match(r'^  new:', l):
            new_lines.append('  new: true\n')
        elif re.match(r'^  added_date:', l):
            new_lines.append(f'  added_date: "{today_str}"\n')
        else:
            new_lines.append(l)

    if new_lines and not new_lines[-1].endswith("\n"):
        new_lines[-1] += "\n"

    if not has_new:
        new_lines.append('  new: true\n')
    if not has_date:
        new_lines.append(f'  added_date: "{today_str}"\n')
    return new_lines


def expire_old_new_flag(block_lines, today_date):
    added_date_str = None
    has_new_true = False

    for l in block_lines:
        if re.match(r'^  new:\s*true', l):
            has_new_true = True
        m_date = re.match(r'^  added_date:\s*"([^"]+)"', l)
        if m_date:
            added_date_str = m_date.group(1)

    if not has_new_true or not added_date_str:
        return block_lines, False

    try:
        added_dt = datetime.date.fromisoformat(added_date_str)
        if (today_date - added_dt).days >= NEW_BADGE_DAYS:
            cleaned = [
                l for l in block_lines
                if not re.match(r'^  new:', l) and not re.match(r'^  added_date:', l)
            ]
            return cleaned, True
    except ValueError:
        pass

    return block_lines, False


def update_yaml_file(filepath):
    with open(filepath, "r", encoding="utf-8") as f:
        lines = f.readlines()

    today_date = datetime.date.today()
    today_str = today_date.isoformat()
    updated = False
    output_lines = []
    i = 0

    while i < len(lines):
        if lines[i].startswith("- name:"):
            block_start = i
            block_end = i + 1
            while block_end < len(lines) and not lines[block_end].startswith("- name:"):
                block_end += 1

            block = list(lines[block_start:block_end])
            block_changed = False
            repo = None
            asset_match = None
            exclude_words = []
            has_downloads = False

            for line in block:
                m_repo = re.match(r'^  github_repo:\s*"([^"]+)"', line)
                if m_repo:
                    repo = m_repo.group(1)
                m_asset = re.match(r'^  github_asset_match:\s*"([^"]+)"', line)
                if m_asset:
                    asset_match = m_asset.group(1).lower()
                m_exclude = re.match(r'^  github_exclude_match:\s*"([^"]+)"', line)
                if m_exclude:
                    exclude_words = [w.strip().lower() for w in m_exclude.group(1).split(",") if w.strip()]
                if line.startswith("  downloads:"):
                    has_downloads = True

            if repo:
                try:
                    release = get_latest_release(repo)
                    tag = release.get("tag_name", "").lstrip("vV")
                    assets = release.get("assets", [])

                    if tag:
                        for idx in range(len(block)):
                            if re.match(r'^  version:', block[idx]):
                                new_line = f'  version: "{tag}"\n'
                                if block[idx] != new_line:
                                    block[idx] = new_line
                                    block_changed = True

                    if has_downloads:
                        idx = 0
                        while idx < len(block):
                            if re.match(r'^\s*-\s*label:', block[idx]):
                                item_end = idx + 1
                                while item_end < len(block) and not re.match(r'^\s*-\s*label:', block[item_end]) and block[item_end].startswith("    "):
                                    item_end += 1

                                sub_match = None
                                sub_exclude = []
                                for s_idx in range(idx, item_end):
                                    m_sub = re.match(r'^\s*github_asset_match:\s*"([^"]+)"', block[s_idx])
                                    if m_sub:
                                        sub_match = m_sub.group(1).lower()
                                    m_sub_ex = re.match(r'^\s*github_exclude_match:\s*"([^"]+)"', block[s_idx])
                                    if m_sub_ex:
                                        sub_exclude = [w.strip().lower() for w in m_sub_ex.group(1).split(",") if w.strip()]

                                if sub_match or sub_exclude:
                                    sub_apk = find_matching_apk(assets, sub_match, sub_exclude)
                                    if sub_apk:
                                        sub_size = format_size(sub_apk["size"])
                                        sub_url = sub_apk["browser_download_url"]
                                        for s_idx in range(idx, item_end):
                                            if re.match(r'^\s*-\s*label:', block[s_idx]):
                                                new_label = re.sub(r'\(\d+\s*MB\)', f'({sub_size})', block[s_idx])
                                                if block[s_idx] != new_label:
                                                    block[s_idx] = new_label
                                                    block_changed = True
                                            elif re.match(r'^\s*url:', block[s_idx]):
                                                new_url_line = f'      url: "{sub_url}"\n'
                                                if block[s_idx] != new_url_line:
                                                    block[s_idx] = new_url_line
                                                    block_changed = True
                                idx = item_end
                            else:
                                idx += 1
                    else:
                        apk_asset = find_matching_apk(assets, asset_match, exclude_words)
                        if tag and apk_asset:
                            new_size = format_size(apk_asset["size"])
                            new_url = apk_asset["browser_download_url"]
                            for idx in range(len(block)):
                                if re.match(r'^  size:', block[idx]):
                                    new_line = f'  size: "{new_size}"\n'
                                    if block[idx] != new_line:
                                        block[idx] = new_line
                                        block_changed = True
                                elif re.match(r'^  apk_url:', block[idx]):
                                    new_line = f'  apk_url: "{new_url}"\n'
                                    if block[idx] != new_line:
                                        block[idx] = new_line
                                        block_changed = True

                except Exception as e:
                    print(f"Skipping {repo} due to error: {e}")

            if block_changed:
                # नया वर्ज़न मिलने पर अपने आप 'New' बैज और आज की तारीख लगाएगा
                trailing_blanks = []
                while block and block[-1].strip() == "":
                    trailing_blanks.append(block.pop())
                block = set_new_flag(block, today_str) + trailing_blanks
                updated = True
            else:
                # 14 दिन पुराने हो चुके 'New' बैज को अपने आप हटाएगा
                block, expired = expire_old_new_flag(block, today_date)
                if expired:
                    updated = True

            output_lines.extend(block)
            i = block_end
        else:
            output_lines.append(lines[i])
            i += 1

    if updated:
        with open(filepath, "w", encoding="utf-8") as f:
            f.writelines(output_lines)
        print(f"Updated: {filepath}")


if __name__ == "__main__":
    for yml_file in sorted(glob.glob("_data/*.yml")):
        update_yaml_file(yml_file)
