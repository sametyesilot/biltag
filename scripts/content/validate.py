"""Validate area, duel, and exam content. Usage: python3 scripts/content/validate.py [file ...]"""

import glob
import json
import sys

AREAS = {'room', 'kitchen', 'transit', 'school', 'library', 'cafe', 'pizzeria', 'market', 'gym', 'pharmacy', 'car'}
RARITIES = {'common', 'rare', 'epic', 'legendary'}
LEVELS = {'A1', 'A2', 'B1', 'B2'}
EFFECTS = {'tokenBoost', 'extraTime', 'dailyHint', 'streakShield'}
REQUIRED_EXAM_FIELDS = ('id', 'topic', 'level', 'question', 'options', 'answer', 'explanation')


def check_area(data):
    errors = []
    area_id = data.get('id')
    required = ('id', 'name', 'nameEn', 'timeOfDay', 'tokenName', 'baseModel', 'slots', 'items', 'vocabulary', 'phrases', 'scenarios')
    for key in required:
        if key not in data:
            errors.append(f'eksik alan: {key}')
    if area_id not in AREAS:
        errors.append(f'geçersiz id {area_id}')
    if data.get('baseModel') != f'/models/areas/{area_id}/base.glb':
        errors.append('baseModel yolu yanlış')

    categories = set()
    slot_ids = set()
    for slot in data.get('slots', []):
        slot_ids.add(slot.get('id'))
        categories.update(slot.get('accepts', []))
        if not isinstance(slot.get('position'), list) or len(slot['position']) != 3:
            errors.append(f"slot {slot.get('id')} position")

    item_ids = set()
    for item in data.get('items', []):
        item_id = item.get('id')
        item_ids.add(item_id)
        if item.get('areaId') != area_id:
            errors.append(f'{item_id} areaId')
        if item.get('model') != f'/models/items/{area_id}/{item_id}.glb':
            errors.append(f'{item_id} model yolu')
        if item.get('rarity') not in RARITIES:
            errors.append(f'{item_id} rarity')
        if item.get('category') not in categories:
            errors.append(f"{item_id} kategorisi '{item.get('category')}' hiçbir slota uymuyor")
        effect = item.get('effect')
        if effect and effect.get('type') not in EFFECTS:
            errors.append(f'{item_id} effect')

    items = data.get('items', [])
    functional_count = sum(bool(item.get('effect')) for item in items)
    if not 20 <= len(items) <= 24:
        errors.append(f"eşya sayısı {len(items)}")
    if functional_count > 3:
        errors.append(f'işlevsel eşya fazla: {functional_count}')
    if sum(item.get('rarity') == 'legendary' for item in items) != 2:
        errors.append('tam 2 legendary olmalı')
    for item in items:
        if item.get('rarity') == 'legendary' and 'unlock' not in item:
            errors.append(f"{item.get('id')} legendary unlock yok")

    for vocabulary in data.get('vocabulary', []):
        if vocabulary.get('itemId') and vocabulary['itemId'] not in item_ids:
            errors.append(f"vocab itemId {vocabulary['itemId']} yok")
    if len(data.get('vocabulary', [])) < 20:
        errors.append(f"kelime az: {len(data.get('vocabulary', []))}")
    if len(data.get('phrases', [])) < 8:
        errors.append(f"kalıp az: {len(data.get('phrases', []))}")

    scenarios = data.get('scenarios', [])
    if len(scenarios) < 3:
        errors.append('en az 3 senaryo olmalı')
    for scenario in scenarios:
        if scenario.get('areaId') != area_id or scenario.get('level') not in LEVELS:
            errors.append(f"{scenario.get('id')} areaId/level")
        tasks = scenario.get('tasks', [])
        if 'dialogue' not in [task.get('type') for task in tasks]:
            errors.append(f"{scenario.get('id')} dialogue yok")
        for task in tasks:
            if 'reward' not in task:
                errors.append(f"{scenario.get('id')} reward eksik")
            if task.get('type') in ('choice', 'listening'):
                options = task.get('options', [])
                answer = task.get('answer')
                if not isinstance(answer, int) or isinstance(answer, bool) or not 0 <= answer < len(options):
                    errors.append(f"{scenario.get('id')} answer index")
            if task.get('type') == 'objectName' and task.get('itemId') not in item_ids:
                errors.append(f"{scenario.get('id')} objectName itemId {task.get('itemId')}")
            if task.get('type') == 'fillBlank' and '___' not in task.get('sentence', ''):
                errors.append(f"{scenario.get('id')} fillBlank ___ yok")
            if task.get('type') == 'dialogue':
                script = task.get('script', [])
                for step in script:
                    if sum(bool(choice.get('correct')) for choice in step.get('choices', [])) != 1:
                        errors.append(f"{scenario.get('id')} diyalog adımında tam 1 doğru olmalı")
                if len(script) < 3:
                    errors.append(f"{scenario.get('id')} diyalog en az 3 adım")
    return errors


def check_duel(data):
    errors = []
    area_id = data.get('areaId')
    if area_id not in AREAS:
        errors.append(f'geçersiz duel areaId {area_id}')

    area_path = f'content/areas/{area_id}.json'
    try:
        area = json.load(open(area_path, encoding='utf-8'))
        area_phrases = {phrase.get('en') for phrase in area.get('phrases', [])}
    except (OSError, json.JSONDecodeError) as error:
        area_phrases = set()
        errors.append(f'alan sözleşmesi okunamadı ({area_path}): {error}')

    for key in ('inviteLines', 'acceptLines', 'declineLines'):
        lines = data.get(key)
        if not isinstance(lines, list) or len(lines) < 4:
            errors.append(f'{key}: en az 4 kalıp olmalı')
            continue
        for index, line in enumerate(lines):
            if not isinstance(line, dict) or not line.get('en') or not line.get('tr'):
                errors.append(f'{key}[{index}]: en ve tr metni gerekli')

    rounds = data.get('rounds')
    if not isinstance(rounds, list) or len(rounds) < 12:
        errors.append('rounds: en az 12 tur olmalı')
        rounds = rounds if isinstance(rounds, list) else []
    ids = [round_.get('id') for round_ in rounds if isinstance(round_, dict)]
    if len(ids) != len(set(ids)):
        errors.append('round id değerleri benzersiz olmalı')
    for level in LEVELS:
        count = sum(round_.get('level') == level for round_ in rounds if isinstance(round_, dict))
        if count < 3:
            errors.append(f'{level}: en az 3 tur olmalı (şu an {count})')

    for round_ in rounds:
        if not isinstance(round_, dict):
            errors.append('round girdisi nesne olmalı')
            continue
        round_id = round_.get('id', '<id yok>')
        if not round_id or round_.get('level') not in LEVELS:
            errors.append(f'{round_id}: id/level geçersiz')
        situation = round_.get('situation')
        if not isinstance(situation, dict) or not situation.get('en') or not situation.get('tr'):
            errors.append(f'{round_id}: situation en/tr gerekli')
        if not round_.get('npc'):
            errors.append(f'{round_id}: npc metni eksik')
        options = round_.get('options')
        if not isinstance(options, list) or len(options) != 4:
            errors.append(f'{round_id}: tam 4 seçenek olmalı')
            continue
        qualities = [option.get('quality') for option in options if isinstance(option, dict)]
        if len(qualities) != 4 or sorted(qualities) != [0, 1, 2, 3]:
            errors.append(f'{round_id}: quality 0, 1, 2, 3 değerlerinin her biri bir kez bulunmalı')
        for index, option in enumerate(options):
            if not isinstance(option, dict) or not option.get('text') or not option.get('feedback'):
                errors.append(f'{round_id} options[{index}]: text/feedback gerekli')

    role_cards = data.get('roleCards')
    if not isinstance(role_cards, list) or len(role_cards) < 3:
        errors.append('roleCards: en az 3 rol kartı olmalı')
        role_cards = role_cards if isinstance(role_cards, list) else []
    role_ids = [card.get('id') for card in role_cards if isinstance(card, dict)]
    if len(role_ids) != len(set(role_ids)):
        errors.append('role card id değerleri benzersiz olmalı')
    for card in role_cards:
        if not isinstance(card, dict):
            errors.append('role card girdisi nesne olmalı')
            continue
        card_id = card.get('id', '<id yok>')
        if not card.get('id') or card.get('level') not in LEVELS or not isinstance(card.get('durationSec'), int) or card.get('durationSec', 0) <= 0:
            errors.append(f'{card_id}: id/level/durationSec geçersiz')
        if not card.get('openingLine'):
            errors.append(f'{card_id}: openingLine eksik')
        for role_key in ('roleA', 'roleB'):
            role = card.get(role_key)
            if not isinstance(role, dict) or not role.get('role') or not role.get('goal'):
                errors.append(f'{card_id}.{role_key}: role/goal gerekli')
                continue
            targets = role.get('targetPhrases')
            if not isinstance(targets, list) or not targets:
                errors.append(f'{card_id}.{role_key}: targetPhrases boş olamaz')
                continue
            for phrase in targets:
                if phrase not in area_phrases:
                    errors.append(f'{card_id}.{role_key}: target phrase alan kalıplarında yok: {phrase}')
    return errors


def check_exam(data):
    errors = []
    questions = data.get('questions')
    if not isinstance(questions, list) or not questions:
        return ['questions: boş olmayan liste olmalı']
    ids = []
    for index, question in enumerate(questions):
        if not isinstance(question, dict):
            errors.append(f'questions[{index}]: nesne olmalı')
            continue
        missing = [field for field in REQUIRED_EXAM_FIELDS if field not in question]
        if missing:
            errors.append(f"questions[{index}]: eksik alanlar {', '.join(missing)}")
            continue
        ids.append(question['id'])
        if not all(isinstance(question[field], str) and question[field].strip() for field in ('id', 'topic', 'question', 'explanation')):
            errors.append(f"questions[{index}]: id/topic/question/explanation metin olmalı")
        if question['level'] not in LEVELS:
            errors.append(f"questions[{index}]: level geçersiz")
        options = question['options']
        answer = question['answer']
        if not isinstance(options, list) or len(options) < 2 or not all(isinstance(option, str) and option.strip() for option in options):
            errors.append(f"questions[{index}]: en az iki dolu seçenek gerekli")
        elif not isinstance(answer, int) or isinstance(answer, bool) or not 0 <= answer < len(options):
            errors.append(f"questions[{index}]: answer seçenek indeksleri dışında")
    if len(ids) != len(set(ids)):
        errors.append('exam soru id değerleri benzersiz olmalı')
    return errors


def check(path):
    with open(path, encoding='utf-8') as source:
        data = json.load(source)
    if isinstance(data, dict) and 'rounds' in data and 'areaId' in data:
        return check_duel(data)
    if isinstance(data, dict) and 'questions' in data:
        return check_exam(data)
    return check_area(data)


def default_files():
    areas = [path for path in sorted(glob.glob('content/areas/*.json')) if not path.endswith('_mock.json')]
    duels = sorted(glob.glob('content/duels/*.json'))
    return areas + duels + ['content/exam.json']


def main():
    files = sys.argv[1:] or default_files()
    failed = False
    for path in files:
        try:
            errors = check(path)
        except Exception as error:  # malformed JSON or unexpected field shape
            errors = [f'doğrulanamadı: {error}']
        print(('HATA' if errors else 'OK  ') + ' ' + path)
        for error in errors:
            print('   -', error)
        failed = failed or bool(errors)
    return 1 if failed else 0


if __name__ == '__main__':
    sys.exit(main())
