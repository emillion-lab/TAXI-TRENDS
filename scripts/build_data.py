#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Строи компактните данни за страницата от всички снимки Sofia_*.json(.gz) в TAXI.

Употреба:  build_data.py <папка-с-TAXI> <изходна-папка>

Изход:
  meta.json    — снимки, компании, описание на формата
  plates.json  — регистрационни номера и модел (по ред на редовете в matrix.bin)
  matrix.bin   — uint16 little-endian, ред = кола, колона = снимка
                 0 = няма я в регистъра; иначе ((индекс на компания + 1) << 1) | валиден

„В регистъра" = колата е в списъка `vehicles` на компанията в тази снимка.
„Валиден" = за колата има лиценз под същата компания, чийто validTo (местна дата,
Europe/Sofia) е >= датата на снимката. Шофьори и лични данни не се копират.
"""
import sys, os, re, io, gzip, json, glob
from array import array
from datetime import datetime, timezone
from zoneinfo import ZoneInfo

SOF = ZoneInfo('Europe/Sofia')


def load(path):
    opener = gzip.open if path.endswith('.gz') else io.open
    with opener(path, 'rt', encoding='utf-8') as fh:
        return json.load(fh)


def local_date(s):
    if not s:
        return None
    try:
        dt = datetime.fromisoformat(str(s).replace('Z', '+00:00'))
    except ValueError:
        return None
    if dt.year < 1900:
        return None
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(SOF).date()


def norm(s):
    return re.sub(r'\s+', '', (s or '')).upper()


def parse(path, day):
    """plate -> (оператор, валиден 0/1, модел); брой конфликти."""
    out, conflicts = {}, 0
    for it in load(path):
        name = (it.get('operatorName') or 'ДРУГИ').strip() or 'ДРУГИ'
        best = {}
        for vd in it.get('taxiLicensesVehiclesDrivers') or []:
            v = vd.get('taxiLicenseVehicle') or {}
            r = norm(v.get('registerNumber') or v.get('regNumber'))
            if not r:
                continue
            vt = local_date((vd.get('taxiLicense') or {}).get('validTo'))
            if vt and (r not in best or vt > best[r]):
                best[r] = vt
        for v in it.get('vehicles') or []:
            r = norm(v.get('registerNumber') or v.get('regNumber'))
            if not r:
                continue
            ok = 1 if (r in best and best[r] >= day) else 0
            if r in out:
                conflicts += 1
            out[r] = (name, ok, (v.get('markAndModel') or '').strip())
    return out, conflicts


def main(src, dst):
    paths = {}
    for p in glob.glob(os.path.join(src, 'Sofia_*.json')) + glob.glob(os.path.join(src, 'Sofia_*.json.gz')):
        m = re.search(r'(\d{4}-\d{2}-\d{2})', os.path.basename(p))
        if not m:
            continue
        k = m.group(1)
        if k not in paths or p.endswith('.gz'):
            paths[k] = p
    ids = sorted(paths)
    if len(ids) < 2:
        raise SystemExit('ГРЕШКА: трябват поне две снимки в ' + src)

    snaps, ops, idn, conflicts = [], {}, {}, 0
    for k in ids:
        day = datetime.strptime(k, '%Y-%m-%d').date()
        s, c = parse(paths[k], day)
        conflicts += c
        snaps.append(s)
        for name, _, _ in s.values():
            if name not in ops:
                ops[name] = len(ops)
    if len(ops) >= 32767:
        raise SystemExit('ГРЕШКА: твърде много компании за uint16')

    plates = sorted(set().union(*[set(s) for s in snaps]))
    row = {p: i for i, p in enumerate(plates)}
    S = len(ids)
    M = array('H', bytes(2 * len(plates) * S))
    models = [''] * len(plates)
    for si, s in enumerate(snaps):
        for p, (name, ok, model) in s.items():
            i = row[p]
            M[i * S + si] = ((ops[name] + 1) << 1) | ok
            if model:
                models[i] = model
    if sys.byteorder == 'big':
        M.byteswap()

    # идентификатор на компанията от последната снимка, в която я има
    for k in ids:
        for it in load(paths[k]):
            n = (it.get('operatorName') or 'ДРУГИ').strip() or 'ДРУГИ'
            if it.get('operatorIdn'):
                idn[n] = str(it['operatorIdn'])

    os.makedirs(dst, exist_ok=True)
    meta = {
        'source': 'emillion-lab/TAXI',
        'built_from': ids[-1],
        'snapshots': [{'id': k} for k in ids],
        'operators': [{'n': n, 'i': idn.get(n, '')} for n, _ in sorted(ops.items(), key=lambda x: x[1])],
        'encoding': 'matrix.bin: uint16 LE, ред=кола (plates.json), колона=снимка; 0=няма; ((компания+1)<<1)|валиден',
    }
    with io.open(os.path.join(dst, 'meta.json'), 'w', encoding='utf-8') as fh:
        json.dump(meta, fh, ensure_ascii=False, separators=(',', ':'))
    with io.open(os.path.join(dst, 'plates.json'), 'w', encoding='utf-8') as fh:
        json.dump({'p': plates, 'm': models}, fh, ensure_ascii=False, separators=(',', ':'))
    with open(os.path.join(dst, 'matrix.bin'), 'wb') as fh:
        M.tofile(fh)

    print('снимки:', S, ids[0], '->', ids[-1])
    print('компании:', len(ops), ' коли (уникални номера):', len(plates), ' конфликти (номер под >1 компания в снимка):', conflicts)
    print('matrix.bin:', 2 * len(plates) * S, 'байта')


if __name__ == '__main__':
    if len(sys.argv) != 3:
        raise SystemExit(__doc__)
    main(sys.argv[1], sys.argv[2])
