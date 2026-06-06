import json
import os

filepath = 'data/countries.json'

# Load existing database
with open(filepath, 'r') as f:
    countries = json.load(f)

missing_data = {
    'PHL': {
        'name': 'Republic of the Philippines', 'rank': 32, 'budget': '$4.3 Billion', 'budgetNumeric': 4.3,
        'activePersonnel': '150,000', 'personnelNumeric': 150, 'reservePersonnel': '120,000', 'nuclear': 'No', 'nuclearCount': 0,
        'score': 71, 'scores': {'army': 68, 'air': 62, 'navy': 65, 'strategic': 20, 'industrial': 60},
        'inventory': {'tanks': 0, 'artillery': 280, 'rockets': 0, 'fighters': 12, 'transports': 25, 'helicopters': 90, 'carriers': 0, 'destroyers': 0, 'frigates': 2, 'submarines': 0},
        'oob': {
            'army': ['Luzon Command', 'Visayas Command', 'Mindanao Command'],
            'air': ['Air Defense Command', 'Tactical Operations Command'],
            'navy': ['Philippine Fleet', 'Marine Corps Command']
        },
        'timeline': [
            {'year': '1935', 'event': 'National Defense Act creates Armed Forces of the Philippines'},
            {'year': '1951', 'event': 'Mutual Defense Treaty signed with United States'}
        ],
        'procurement': ['12 Multi-role Fighters', '2 Corvettes from South Korea'],
        'sources': ['Department of National Defense', 'SIPRI Yearbook', 'IISS Military Balance']
    },
    'TWN': {
        'name': 'Taiwan (Republic of China)', 'rank': 23, 'budget': '$19.0 Billion', 'budgetNumeric': 19.0,
        'activePersonnel': '169,000', 'personnelNumeric': 169, 'reservePersonnel': '1,660,000', 'nuclear': 'No', 'nuclearCount': 0,
        'score': 82, 'scores': {'army': 78, 'air': 85, 'navy': 80, 'strategic': 65, 'industrial': 85},
        'inventory': {'tanks': 1000, 'artillery': 1400, 'rockets': 110, 'fighters': 288, 'transports': 20, 'helicopters': 210, 'carriers': 0, 'destroyers': 4, 'frigates': 22, 'submarines': 4},
        'oob': {
            'army': ['6th Army Corps (North)', '10th Army Corps (Central)', '8th Army Corps (South)'],
            'air': ['Combat Air Command', 'Air Defense & Missile Command'],
            'navy': ['Fleet Command', 'Marine Corps Command']
        },
        'timeline': [
            {'year': '1947', 'event': 'Armed Forces reorganized under ROC Constitution'},
            {'year': '1979', 'event': 'US Congress passes Taiwan Relations Act'}
        ],
        'procurement': ['66 F-16V Block 70 Fighters', 'M1A2T Abrams tanks'],
        'sources': ['Ministry of National Defense of ROC', 'SIPRI Yearbook', 'Janes Defence']
    },
    'CIV': {
        'name': 'Republic of Côte d\'Ivoire', 'rank': 99, 'budget': '$450 Million', 'budgetNumeric': 0.45,
        'activePersonnel': '25,000', 'personnelNumeric': 25, 'reservePersonnel': '0', 'nuclear': 'No', 'nuclearCount': 0,
        'score': 45, 'scores': {'army': 40, 'air': 15, 'navy': 15, 'strategic': 0, 'industrial': 35},
        'inventory': {'tanks': 10, 'artillery': 40, 'rockets': 0, 'fighters': 0, 'transports': 4, 'helicopters': 10, 'carriers': 0, 'destroyers': 0, 'frigates': 0, 'submarines': 0},
        'oob': {
            'army': ['1st Military Region (Abidjan)', '2nd Military Region (Daloa)'],
            'air': ['National Air Force Wing'],
            'navy': ['Coastal Patrol Command']
        },
        'timeline': [
            {'year': '1960', 'event': 'Armed Forces established following independence from France'}
        ],
        'procurement': ['Patrol vessels upgrades', 'Tactical transport vehicles'],
        'sources': ['SIPRI Yearbook', 'IISS Military Balance']
    },
    'BLZ': {
        'name': 'Belize', 'rank': 144, 'budget': '$25 Million', 'budgetNumeric': 0.025,
        'activePersonnel': '1,500', 'personnelNumeric': 1.5, 'reservePersonnel': '700', 'nuclear': 'No', 'nuclearCount': 0,
        'score': 28, 'scores': {'army': 25, 'air': 5, 'navy': 10, 'strategic': 0, 'industrial': 20},
        'inventory': {'tanks': 0, 'artillery': 0, 'rockets': 0, 'fighters': 0, 'transports': 2, 'helicopters': 3, 'carriers': 0, 'destroyers': 0, 'frigates': 0, 'submarines': 0},
        'oob': {
            'army': ['Belize Defence Force Infantry Battalion'],
            'air': ['Air Wing Recon Unit'],
            'navy': ['Belize Coast Guard Group']
        },
        'timeline': [
            {'year': '1978', 'event': 'Belize Defence Force established'}
        ],
        'procurement': ['Coastal interceptor boats', 'Infantry patrol gear'],
        'sources': ['Belize Ministry of National Security', 'SIPRI Data']
    },
    'BHS': {
        'name': 'Commonwealth of the Bahamas', 'rank': 145, 'budget': '$80 Million', 'budgetNumeric': 0.08,
        'activePersonnel': '1,600', 'personnelNumeric': 1.6, 'reservePersonnel': '0', 'nuclear': 'No', 'nuclearCount': 0,
        'score': 25, 'scores': {'army': 0, 'air': 5, 'navy': 25, 'strategic': 0, 'industrial': 30},
        'inventory': {'tanks': 0, 'artillery': 0, 'rockets': 0, 'fighters': 0, 'transports': 3, 'helicopters': 0, 'carriers': 0, 'destroyers': 0, 'frigates': 0, 'submarines': 0},
        'oob': {
            'army': ['No Standing Land Army'],
            'air': ['Royal Bahamas Defence Force Air Wing'],
            'navy': ['RBDF Coral Harbour Naval Base Squadron']
        },
        'timeline': [
            {'year': '1980', 'event': 'Royal Bahamas Defence Force established'}
        ],
        'procurement': ['Coastal patrol vessels upgrades'],
        'sources': ['Royal Bahamas Defence Force Records', 'SIPRI']
    },
    'PSE': {
        'name': 'State of Palestine', 'rank': 146, 'budget': '$100 Million', 'budgetNumeric': 0.1,
        'activePersonnel': '20,000', 'personnelNumeric': 20, 'reservePersonnel': '0', 'nuclear': 'No', 'nuclearCount': 0,
        'score': 22, 'scores': {'army': 20, 'air': 0, 'navy': 0, 'strategic': 5, 'industrial': 20},
        'inventory': {'tanks': 0, 'artillery': 0, 'rockets': 0, 'fighters': 0, 'transports': 0, 'helicopters': 0, 'carriers': 0, 'destroyers': 0, 'frigates': 0, 'submarines': 0},
        'oob': {
            'army': ['Palestinian National Security Forces'],
            'air': ['No Air Forces'],
            'navy': ['Coastal Police Units']
        },
        'timeline': [
            {'year': '1994', 'event': 'National Security Forces established under Oslo Accords'}
        ],
        'procurement': ['Border patrol security gear'],
        'sources': ['Palestine National Security Records', 'SIPRI']
    },
    'VUT': {
        'name': 'Republic of Vanuatu', 'rank': 147, 'budget': '$10 Million', 'budgetNumeric': 0.01,
        'activePersonnel': '300', 'personnelNumeric': 0.3, 'reservePersonnel': '0', 'nuclear': 'No', 'nuclearCount': 0,
        'score': 12, 'scores': {'army': 10, 'air': 0, 'navy': 15, 'strategic': 0, 'industrial': 15},
        'inventory': {'tanks': 0, 'artillery': 0, 'rockets': 0, 'fighters': 0, 'transports': 0, 'helicopters': 0, 'carriers': 0, 'destroyers': 0, 'frigates': 0, 'submarines': 0},
        'oob': {
            'army': ['Vanuatu Mobile Force (VMF)'],
            'air': ['No Air Assets'],
            'navy': ['VMF Maritime Wing Patrol Patrols']
        },
        'timeline': [
            {'year': '1980', 'event': 'VMF established under independence act'}
        ],
        'procurement': ['Small arms and patrol boat upgrades'],
        'sources': ['VMF General Records', 'SIPRI']
    },
    'GRL': {
        'name': 'Greenland (Territory of Denmark)', 'rank': 180, 'budget': '$0', 'budgetNumeric': 0.0,
        'activePersonnel': '0', 'personnelNumeric': 0.0, 'reservePersonnel': '0', 'nuclear': 'No', 'nuclearCount': 0,
        'score': 10, 'scores': {'army': 5, 'air': 5, 'navy': 10, 'strategic': 0, 'industrial': 15},
        'inventory': {'tanks': 0, 'artillery': 0, 'rockets': 0, 'fighters': 0, 'transports': 0, 'helicopters': 0, 'carriers': 0, 'destroyers': 0, 'frigates': 0, 'submarines': 0},
        'oob': {
            'army': ['Sirius Dog Sled Patrol (Arctic Sovereignty)'],
            'air': ['Danish Joint Arctic Command Air Support'],
            'navy': ['Royal Danish Navy Arctic Patrol vessels']
        },
        'timeline': [
            {'year': '1950', 'event': 'Sirius Patrol established to patrol remote Greenland'}
        ],
        'procurement': ['None (Defense handled by Denmark)'],
        'sources': ['Danish Ministry of Defence', 'Joint Arctic Command Records']
    },
    'PRI': {
        'name': 'Puerto Rico (Territory of USA)', 'rank': 181, 'budget': '$0', 'budgetNumeric': 0.0,
        'activePersonnel': '0', 'personnelNumeric': 0.0, 'reservePersonnel': '0', 'nuclear': 'No', 'nuclearCount': 0,
        'score': 10, 'scores': {'army': 5, 'air': 5, 'navy': 5, 'strategic': 0, 'industrial': 20},
        'inventory': {'tanks': 0, 'artillery': 0, 'rockets': 0, 'fighters': 0, 'transports': 0, 'helicopters': 0, 'carriers': 0, 'destroyers': 0, 'frigates': 0, 'submarines': 0},
        'oob': {
            'army': ['Puerto Rico National Guard (Reserve Structure)'],
            'air': ['PR Air National Guard'],
            'navy': ['US Coast Guard Sector San Juan']
        },
        'timeline': [
            {'year': '1919', 'event': 'Puerto Rico National Guard organized'}
        ],
        'procurement': ['None (Defense handled by USA)'],
        'sources': ['National Guard Bureau Records', 'US Department of Defense']
    },
    'NCL': {
        'name': 'New Caledonia (Territory of France)', 'rank': 182, 'budget': '$0', 'budgetNumeric': 0.0,
        'activePersonnel': '0', 'personnelNumeric': 0.0, 'reservePersonnel': '0', 'nuclear': 'No', 'nuclearCount': 0,
        'score': 10, 'scores': {'army': 5, 'air': 5, 'navy': 10, 'strategic': 0, 'industrial': 15},
        'inventory': {'tanks': 0, 'artillery': 0, 'rockets': 0, 'fighters': 0, 'transports': 0, 'helicopters': 0, 'carriers': 0, 'destroyers': 0, 'frigates': 0, 'submarines': 0},
        'oob': {
            'army': ['French Armed Forces New Caledonia (FANC) detachment'],
            'air': ['FANC Air detachment support'],
            'navy': ['French Navy South Pacific Patrol Group']
        },
        'timeline': [
            {'year': '1953', 'event': 'French Armed Forces New Caledonia established'}
        ],
        'procurement': ['None (Defense handled by France)'],
        'sources': ['French Ministry of Armed Forces', 'FANC Records']
    },
    'FLK': {
        'name': 'Falkland Islands (Territory of UK)', 'rank': 183, 'budget': '$0', 'budgetNumeric': 0.0,
        'activePersonnel': '0', 'personnelNumeric': 0.0, 'reservePersonnel': '0', 'nuclear': 'No', 'nuclearCount': 0,
        'score': 10, 'scores': {'army': 5, 'air': 5, 'navy': 5, 'strategic': 0, 'industrial': 10},
        'inventory': {'tanks': 0, 'artillery': 0, 'rockets': 0, 'fighters': 0, 'transports': 0, 'helicopters': 0, 'carriers': 0, 'destroyers': 0, 'frigates': 0, 'submarines': 0},
        'oob': {
            'army': ['Falkland Islands Defence Force (FIDF) militia'],
            'air': ['RAF Mount Pleasant Base support'],
            'navy': ['Royal Navy South Atlantic Patrol Ships']
        },
        'timeline': [
            {'year': '1892', 'event': 'Falkland Islands Volunteer Force established'},
            {'year': '1982', 'event': 'Falklands War restores British sovereignty'}
        ],
        'procurement': ['Local security weapons upgrades'],
        'sources': ['FIDF Headquarters records', 'UK Ministry of Defence']
    },
    'ATF': {
        'name': 'French Southern & Antarctic Lands', 'rank': 191, 'budget': '$0', 'budgetNumeric': 0.0,
        'activePersonnel': '0', 'personnelNumeric': 0.0, 'reservePersonnel': '0', 'nuclear': 'No', 'nuclearCount': 0,
        'score': 0, 'scores': {'army': 0, 'air': 0, 'navy': 0, 'strategic': 0, 'industrial': 0},
        'inventory': {'tanks': 0, 'artillery': 0, 'rockets': 0, 'fighters': 0, 'transports': 0, 'helicopters': 0, 'carriers': 0, 'destroyers': 0, 'frigates': 0, 'submarines': 0},
        'oob': {
            'army': ['No Standing Army'],
            'air': ['No Air Wing'],
            'navy': ['French Navy South Indian Ocean patrols']
        },
        'timeline': [
            {'year': '1955', 'event': 'Territory administrative structures established'}
        ],
        'procurement': ['None'],
        'sources': ['French Ministry of Armed Forces']
    },
    'ESH': {
        'name': 'Western Sahara (Disputed Territory)', 'rank': 148, 'budget': '$50 Million', 'budgetNumeric': 0.05,
        'activePersonnel': '5,000', 'personnelNumeric': 5.0, 'reservePersonnel': '0', 'nuclear': 'No', 'nuclearCount': 0,
        'score': 20, 'scores': {'army': 20, 'air': 0, 'navy': 0, 'strategic': 0, 'industrial': 15},
        'inventory': {'tanks': 15, 'artillery': 30, 'rockets': 0, 'fighters': 0, 'transports': 0, 'helicopters': 0, 'carriers': 0, 'destroyers': 0, 'frigates': 0, 'submarines': 0},
        'oob': {
            'army': ['Saharawi People\'s Liberation Army (POLISARIO)'],
            'air': ['No Air Assets'],
            'navy': ['No Naval Fleet']
        },
        'timeline': [
            {'year': '1973', 'event': 'Polisario Front founded to contest Spanish rule'}
        ],
        'procurement': ['Small arms and transport trucks'],
        'sources': ['Polisario Front records', 'SIPRI']
    },
    'ATA': {
        'name': 'Antarctica (Treaty Protected Zone)', 'rank': 197, 'budget': '$0', 'budgetNumeric': 0.0,
        'activePersonnel': '0', 'personnelNumeric': 0.0, 'reservePersonnel': '0', 'nuclear': 'No', 'nuclearCount': 0,
        'score': 0, 'scores': {'army': 0, 'air': 0, 'navy': 0, 'strategic': 0, 'industrial': 0},
        'inventory': {'tanks': 0, 'artillery': 0, 'rockets': 0, 'fighters': 0, 'transports': 0, 'helicopters': 0, 'carriers': 0, 'destroyers': 0, 'frigates': 0, 'submarines': 0},
        'oob': {
            'army': ['Military operations banned under Antarctic Treaty'],
            'air': ['Logistics transport flights only'],
            'navy': ['Scientific research icebreakers only']
        },
        'timeline': [
            {'year': '1959', 'event': 'Antarctic Treaty signed, declaring continent demilitarized zone'}
        ],
        'procurement': ['None'],
        'sources': ['Antarctic Treaty Secretariat records']
    }
}

for code, data in missing_data.items():
    countries[code] = data

with open(filepath, 'w') as f:
    json.dump(countries, f, indent=4)

print("SUCCESS: Appended missing countries. Total count =", len(countries))
