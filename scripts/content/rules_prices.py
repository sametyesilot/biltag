"""Keeps the shop prices in firestore.rules equal to content/. Usage: python3 scripts/content/rules_prices.py [--check]"""

import glob
import json
import re
import sys

RULES = 'firestore.rules'
START, END = '    // PRICES-START (rules_prices.py)\n', '    // PRICES-END\n'


def table(prices):
    return '{' + ', '.join(f"'{key}': {value}" for key, value in prices.items()) + '}'


def generate():
    lines = [START]
    lines.append('    // [coin, area token] of every shop item.\n    function itemPrices(areaId) {\n      return ')
    for path in sorted(glob.glob('content/areas/*.json')):
        if '_mock' in path:
            continue
        area = json.load(open(path, encoding='utf-8'))
        prices = {item['id']: [item['price']['coin'], item['price']['areaToken']] for item in area['items']}
        lines.append(f"areaId == '{area['id']}' ? {table(prices)}\n        : ")
    lines.append('{};\n    }\n')
    wardrobe = json.load(open('content/wardrobe.json', encoding='utf-8'))['items']
    prices = {item['id']: item['price']['coin'] for item in wardrobe if not item.get('default')}
    lines.append(f'    function wardrobePrices() {{\n      return {table(prices)};\n    }}\n')
    return ''.join(lines) + END


def main():
    rules = open(RULES, encoding='utf-8').read()
    pattern = re.compile(re.escape(START) + '.*?' + re.escape(END), re.S)
    if not pattern.search(rules):
        sys.exit('HATA firestore.rules: PRICES bölümü yok')
    updated = pattern.sub(lambda _: generate(), rules)
    if '--check' in sys.argv:
        if updated != rules:
            sys.exit('HATA firestore.rules fiyatları content/ ile aynı değil: python3 scripts/content/rules_prices.py')
        return
    open(RULES, 'w', encoding='utf-8').write(updated)


main()
