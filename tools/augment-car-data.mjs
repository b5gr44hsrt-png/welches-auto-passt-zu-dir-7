import fs from 'node:fs';
import vm from 'node:vm';

const carsPath = 'js/cars.js';
const source = fs.readFileSync(carsPath, 'utf8');
const context = {};

vm.runInNewContext(`${source}\nthis.CARS = CARS;`, context);

const existing = context.CARS;

function slugify(value) {
  return String(value)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function car(brand, model, year, categories, hp, torque, price, engine, acceleration, topSpeed, seats, doors, weight, wikiSearch, origin, drive, fuel) {
  return {
    id: `${slugify(brand)}-${slugify(model)}-${year}`,
    brand,
    model,
    year,
    categories,
    hp,
    torque,
    price,
    engine,
    acceleration,
    topSpeed,
    seats,
    doors,
    weight,
    wikiSearch,
    origin,
    drive,
    fuel,
  };
}

const additions = [
  car('Toyota', 'GR Supra 3.0', 2024, ['coupe', 'sportwagen'], 340, 500, 65900, '3.0L Turbo R6', 4.3, 250, 2, 3, 1540, 'Toyota GR Supra A90', 'Japan', 'Hinterrad', 'Benzin'),
  car('Nissan', 'Z Performance', 2024, ['coupe', 'sportwagen'], 405, 475, 65000, '3.0L Biturbo V6', 4.5, 250, 2, 3, 1604, 'Nissan Z RZ34', 'Japan', 'Hinterrad', 'Benzin'),
  car('Lexus', 'RC F Track Edition', 2024, ['coupe', 'sportwagen'], 464, 520, 102900, '5.0L V8', 4.3, 270, 4, 2, 1765, 'Lexus RC F Track Edition', 'Japan', 'Hinterrad', 'Benzin'),
  car('Jaguar', 'F-Type R Coupe', 2024, ['coupe', 'sportwagen'], 575, 700, 119000, '5.0L V8 Kompressor', 3.7, 300, 2, 3, 1743, 'Jaguar F-Type R Coupe', 'Großbritannien', 'Allrad', 'Benzin'),
  car('Subaru', 'BRZ tS', 2024, ['coupe', 'sportwagen'], 234, 250, 38900, '2.4L Boxer', 6.3, 226, 4, 2, 1290, 'Subaru BRZ second generation', 'Japan', 'Hinterrad', 'Benzin'),
  car('Ford', 'Mustang Dark Horse', 2024, ['coupe', 'sportwagen'], 500, 567, 74400, '5.0L V8', 4.1, 263, 4, 2, 1800, 'Ford Mustang Dark Horse S650', 'USA', 'Hinterrad', 'Benzin'),
  car('BMW', 'M240i xDrive Coupe', 2024, ['coupe'], 374, 500, 58900, '3.0L Turbo R6', 4.3, 250, 4, 2, 1690, 'BMW M240i G42 coupe', 'Deutschland', 'Allrad', 'Benzin'),
  car('Audi', 'TT RS Coupe', 2022, ['coupe', 'sportwagen'], 400, 480, 74000, '2.5L Turbo R5', 3.7, 280, 4, 2, 1515, 'Audi TT RS 8S', 'Deutschland', 'Allrad', 'Benzin'),
  car('Mercedes-AMG', 'CLE 53 Coupe', 2024, ['coupe'], 449, 560, 86000, '3.0L Turbo R6 Hybrid', 4.2, 250, 4, 2, 1950, 'Mercedes-AMG CLE 53 Coupe', 'Deutschland', 'Allrad', 'Benzin'),
  car('Porsche', '911 Turbo S', 2024, ['coupe', 'sportwagen'], 650, 800, 244000, '3.8L Biturbo Boxer', 2.7, 330, 4, 2, 1640, 'Porsche 911 992 Turbo S', 'Deutschland', 'Allrad', 'Benzin'),
  car('Porsche', '911 Dakar', 2024, ['coupe', 'sportwagen'], 480, 570, 222000, '3.0L Biturbo Boxer', 3.4, 240, 4, 2, 1605, 'Porsche 911 Dakar 992', 'Deutschland', 'Allrad', 'Benzin'),
  car('Aston Martin', 'DB12 Coupe', 2024, ['coupe', 'sportwagen'], 680, 800, 250000, '4.0L Biturbo V8', 3.6, 325, 4, 2, 1788, 'Aston Martin DB12 Coupe', 'Großbritannien', 'Hinterrad', 'Benzin'),
  car('Ferrari', '812 Competizione', 2023, ['coupe', 'sportwagen'], 830, 692, 499000, '6.5L V12', 2.9, 340, 2, 2, 1487, 'Ferrari 812 Competizione', 'Italien', 'Hinterrad', 'Benzin'),
  car('Lamborghini', 'Revuelto', 2024, ['coupe', 'sportwagen'], 1015, 807, 500000, '6.5L V12 Hybrid', 2.5, 350, 2, 2, 1772, 'Lamborghini Revuelto', 'Italien', 'Allrad', 'Hybrid'),
  car('McLaren', 'Artura', 2024, ['coupe', 'sportwagen'], 700, 720, 238000, '3.0L V6 Hybrid', 3.0, 330, 2, 2, 1498, 'McLaren Artura', 'Großbritannien', 'Hinterrad', 'Hybrid'),
  car('Maserati', 'GranTurismo Trofeo', 2024, ['coupe', 'sportwagen'], 550, 650, 226000, '3.0L Biturbo V6', 3.5, 320, 4, 2, 1795, 'Maserati GranTurismo Trofeo 2024', 'Italien', 'Allrad', 'Benzin'),
  car('Alfa Romeo', '4C Coupe', 2020, ['coupe', 'sportwagen'], 240, 350, 67000, '1.75L Turbo', 4.5, 258, 2, 2, 1050, 'Alfa Romeo 4C Coupe', 'Italien', 'Hinterrad', 'Benzin'),
  car('Chevrolet', 'Camaro ZL1', 2024, ['coupe', 'sportwagen'], 659, 881, 77000, '6.2L V8 Kompressor', 3.7, 319, 4, 2, 1761, 'Chevrolet Camaro ZL1', 'USA', 'Hinterrad', 'Benzin'),
  car('Dodge', 'Charger Daytona Scat Pack', 2025, ['coupe', 'sportwagen', 'elektro'], 670, 850, 76000, '2 Elektromotoren', 3.4, 216, 5, 2, 2648, 'Dodge Charger Daytona Scat Pack', 'USA', 'Allrad', 'Elektro'),
  car('Hyundai', 'Elantra N', 2024, ['limousine', 'sportwagen'], 280, 392, 41000, '2.0L Turbo', 5.3, 250, 5, 4, 1500, 'Hyundai Elantra N', 'Südkorea', 'Vorderrad', 'Benzin'),

  car('Porsche', '718 Boxster GTS 4.0', 2024, ['cabrio', 'sportwagen'], 400, 420, 96500, '4.0L Boxer', 4.5, 293, 2, 2, 1405, 'Porsche 718 Boxster GTS 4.0', 'Deutschland', 'Hinterrad', 'Benzin'),
  car('BMW', 'M850i xDrive Cabriolet', 2024, ['cabrio'], 530, 750, 135000, '4.4L Biturbo V8', 3.9, 250, 4, 2, 2090, 'BMW 8 Series G14 convertible', 'Deutschland', 'Allrad', 'Benzin'),
  car('Mercedes-AMG', 'CLE 53 Cabriolet', 2024, ['cabrio'], 449, 560, 94000, '3.0L Turbo R6 Hybrid', 4.4, 250, 4, 2, 2090, 'Mercedes-AMG CLE 53 Cabriolet', 'Deutschland', 'Allrad', 'Benzin'),
  car('Audi', 'TT Roadster 45 TFSI', 2022, ['cabrio'], 245, 370, 52000, '2.0L Turbo', 5.5, 250, 2, 2, 1530, 'Audi TT Roadster 8S', 'Deutschland', 'Vorderrad', 'Benzin'),
  car('MINI', 'Cooper S Cabrio', 2024, ['cabrio'], 178, 280, 37700, '2.0L Turbo', 6.9, 230, 4, 2, 1370, 'MINI Cooper Convertible F57', 'Großbritannien', 'Vorderrad', 'Benzin'),
  car('Bentley', 'Continental GTC Speed', 2024, ['cabrio'], 659, 900, 286000, '6.0L W12 Biturbo', 3.7, 335, 4, 2, 2436, 'Bentley Continental GTC Speed', 'Großbritannien', 'Allrad', 'Benzin'),
  car('Maserati', 'MC20 Cielo', 2024, ['cabrio', 'sportwagen'], 630, 730, 265000, '3.0L Biturbo V6', 3.0, 320, 2, 2, 1540, 'Maserati MC20 Cielo', 'Italien', 'Hinterrad', 'Benzin'),
  car('Aston Martin', 'DB12 Volante', 2024, ['cabrio'], 680, 800, 270000, '4.0L Biturbo V8', 3.7, 325, 4, 2, 1898, 'Aston Martin DB12 Volante', 'Großbritannien', 'Hinterrad', 'Benzin'),
  car('Chevrolet', 'Corvette Stingray Convertible', 2024, ['cabrio', 'sportwagen'], 482, 613, 78000, '6.2L V8', 3.5, 296, 2, 2, 1640, 'Chevrolet Corvette C8 convertible', 'USA', 'Hinterrad', 'Benzin'),
  car('Lexus', 'LC 500 Convertible', 2024, ['cabrio'], 464, 530, 117000, '5.0L V8', 4.7, 270, 4, 2, 2035, 'Lexus LC 500 Convertible', 'Japan', 'Hinterrad', 'Benzin'),

  car('BMW', 'X3 M40i', 2024, ['suv'], 360, 500, 73500, '3.0L Turbo R6', 4.9, 250, 5, 5, 1965, 'BMW X3 M40i G01', 'Deutschland', 'Allrad', 'Benzin'),
  car('BMW', 'X7 M60i', 2024, ['suv'], 530, 750, 132000, '4.4L Biturbo V8', 4.7, 250, 7, 5, 2675, 'BMW X7 M60i G07', 'Deutschland', 'Allrad', 'Benzin'),
  car('Mercedes-AMG', 'GLC 43 4MATIC', 2024, ['suv'], 421, 500, 82000, '2.0L Turbo Hybrid', 4.8, 250, 5, 5, 2050, 'Mercedes-AMG GLC 43 X254', 'Deutschland', 'Allrad', 'Benzin'),
  car('Mercedes-AMG', 'G 63', 2024, ['suv'], 585, 850, 189000, '4.0L Biturbo V8', 4.5, 220, 5, 5, 2550, 'Mercedes-AMG G 63 W463', 'Deutschland', 'Allrad', 'Benzin'),
  car('Audi', 'SQ7 TFSI', 2024, ['suv'], 507, 770, 112000, '4.0L Biturbo V8', 4.1, 250, 7, 5, 2270, 'Audi SQ7 4M', 'Deutschland', 'Allrad', 'Benzin'),
  car('Audi', 'Q7 55 TFSI', 2024, ['suv'], 340, 500, 79000, '3.0L Turbo V6', 5.6, 250, 7, 5, 2155, 'Audi Q7 4M facelift', 'Deutschland', 'Allrad', 'Benzin'),
  car('Porsche', 'Macan 4 Electric', 2024, ['suv', 'elektro'], 408, 650, 84500, '2 Elektromotoren', 5.2, 220, 5, 5, 2330, 'Porsche Macan Electric', 'Deutschland', 'Allrad', 'Elektro'),
  car('Porsche', 'Cayenne E-Hybrid', 2024, ['suv'], 470, 650, 107000, '3.0L V6 Hybrid', 4.9, 254, 5, 5, 2495, 'Porsche Cayenne E-Hybrid 2024', 'Deutschland', 'Allrad', 'Hybrid'),
  car('Tesla', 'Model Y Performance', 2024, ['suv', 'elektro'], 534, 660, 60000, '2 Elektromotoren', 3.7, 250, 5, 5, 1997, 'Tesla Model Y Performance', 'USA', 'Allrad', 'Elektro'),
  car('Volvo', 'EX90 Twin Motor Performance', 2025, ['suv', 'elektro'], 517, 910, 95000, '2 Elektromotoren', 4.9, 180, 7, 5, 2818, 'Volvo EX90', 'Schweden', 'Allrad', 'Elektro'),
  car('Kia', 'EV9 GT-Line', 2024, ['suv', 'elektro'], 385, 700, 83000, '2 Elektromotoren', 5.3, 200, 7, 5, 2664, 'Kia EV9', 'Südkorea', 'Allrad', 'Elektro'),
  car('Hyundai', 'Ioniq 9 AWD', 2025, ['suv', 'elektro'], 430, 700, 82000, '2 Elektromotoren', 5.2, 200, 7, 5, 2580, 'Hyundai Ioniq 9', 'Südkorea', 'Allrad', 'Elektro'),
  car('Volkswagen', 'ID.4 GTX', 2024, ['suv', 'elektro'], 340, 545, 56900, '2 Elektromotoren', 5.4, 180, 5, 5, 2248, 'Volkswagen ID.4 GTX', 'Deutschland', 'Allrad', 'Elektro'),
  car('Skoda', 'Enyaq RS', 2024, ['suv', 'elektro'], 340, 545, 61900, '2 Elektromotoren', 5.5, 180, 5, 5, 2250, 'Skoda Enyaq RS', 'Tschechien', 'Allrad', 'Elektro'),
  car('Ford', 'Mustang Mach-E GT', 2024, ['suv', 'elektro'], 487, 860, 76900, '2 Elektromotoren', 4.4, 200, 5, 5, 2273, 'Ford Mustang Mach-E GT', 'USA', 'Allrad', 'Elektro'),
  car('Genesis', 'Electrified GV70', 2024, ['suv', 'elektro'], 490, 700, 69500, '2 Elektromotoren', 4.2, 235, 5, 5, 2310, 'Genesis Electrified GV70', 'Südkorea', 'Allrad', 'Elektro'),
  car('Toyota', 'RAV4 Plug-in Hybrid', 2024, ['suv'], 306, 270, 52900, '2.5L Hybrid', 6.0, 180, 5, 5, 1910, 'Toyota RAV4 Plug-in Hybrid', 'Japan', 'Allrad', 'Hybrid'),
  car('Honda', 'CR-V e:PHEV', 2024, ['suv'], 184, 335, 59900, '2.0L Hybrid', 9.4, 195, 5, 5, 1980, 'Honda CR-V e:PHEV', 'Japan', 'Vorderrad', 'Hybrid'),

  car('BMW', 'M340i xDrive Limousine', 2024, ['limousine'], 374, 500, 71900, '3.0L Turbo R6', 4.4, 250, 5, 4, 1745, 'BMW M340i G20', 'Deutschland', 'Allrad', 'Benzin'),
  car('BMW', '530e Limousine', 2024, ['limousine'], 299, 450, 66400, '2.0L Hybrid', 6.3, 230, 5, 4, 2010, 'BMW 530e G60', 'Deutschland', 'Hinterrad', 'Hybrid'),
  car('Mercedes-Benz', 'C 300', 2024, ['limousine'], 258, 400, 56900, '2.0L Turbo', 6.0, 250, 5, 4, 1700, 'Mercedes-Benz C 300 W206', 'Deutschland', 'Hinterrad', 'Benzin'),
  car('Mercedes-AMG', 'CLA 45 S', 2024, ['limousine', 'sportwagen'], 421, 500, 74800, '2.0L Turbo', 4.1, 270, 5, 4, 1695, 'Mercedes-AMG CLA 45 C118', 'Deutschland', 'Allrad', 'Benzin'),
  car('Audi', 'S4 TDI', 2024, ['limousine'], 341, 700, 71900, '3.0L V6 TDI', 4.6, 250, 5, 4, 1825, 'Audi S4 B9 TDI', 'Deutschland', 'Allrad', 'Diesel'),
  car('Audi', 'A8 60 TFSI e', 2024, ['limousine'], 462, 700, 118000, '3.0L V6 Hybrid', 4.9, 250, 5, 4, 2360, 'Audi A8 60 TFSI e D5', 'Deutschland', 'Allrad', 'Hybrid'),
  car('Tesla', 'Model S Long Range', 2024, ['limousine', 'elektro'], 670, 800, 94990, '2 Elektromotoren', 3.2, 250, 5, 5, 2069, 'Tesla Model S Long Range', 'USA', 'Allrad', 'Elektro'),
  car('Tesla', 'Model 3 Performance Highland', 2024, ['limousine', 'elektro'], 460, 660, 56990, '2 Elektromotoren', 3.1, 262, 5, 4, 1851, 'Tesla Model 3 Performance Highland', 'USA', 'Allrad', 'Elektro'),
  car('Hyundai', 'Ioniq 6 AWD', 2024, ['limousine', 'elektro'], 325, 605, 59900, '2 Elektromotoren', 5.1, 185, 5, 4, 2095, 'Hyundai Ioniq 6', 'Südkorea', 'Allrad', 'Elektro'),
  car('BMW', 'i5 M60 xDrive', 2024, ['limousine', 'elektro'], 601, 820, 99500, '2 Elektromotoren', 3.8, 230, 5, 4, 2305, 'BMW i5 M60', 'Deutschland', 'Allrad', 'Elektro'),
  car('Mercedes-Benz', 'EQE 500 4MATIC', 2024, ['limousine', 'elektro'], 408, 858, 91500, '2 Elektromotoren', 4.7, 210, 5, 4, 2355, 'Mercedes-Benz EQE 500', 'Deutschland', 'Allrad', 'Elektro'),
  car('Porsche', 'Taycan 4S', 2024, ['limousine', 'elektro', 'sportwagen'], 544, 650, 118000, '2 Elektromotoren', 3.7, 250, 4, 4, 2185, 'Porsche Taycan 4S', 'Deutschland', 'Allrad', 'Elektro'),
  car('Lucid', 'Air Grand Touring', 2024, ['limousine', 'elektro'], 819, 1200, 129000, '2 Elektromotoren', 3.2, 270, 5, 4, 2360, 'Lucid Air Grand Touring', 'USA', 'Allrad', 'Elektro'),
  car('Genesis', 'Electrified G80', 2024, ['limousine', 'elektro'], 370, 700, 72900, '2 Elektromotoren', 4.9, 225, 5, 4, 2325, 'Genesis Electrified G80', 'Südkorea', 'Allrad', 'Elektro'),
  car('Toyota', 'Camry Hybrid', 2025, ['limousine'], 232, 221, 41900, '2.5L Hybrid', 7.0, 180, 5, 4, 1620, 'Toyota Camry XV80 Hybrid', 'Japan', 'Vorderrad', 'Hybrid'),

  car('BMW', '330e Touring', 2024, ['kombi'], 292, 420, 57900, '2.0L Hybrid', 6.1, 230, 5, 5, 1900, 'BMW 330e Touring G21', 'Deutschland', 'Hinterrad', 'Hybrid'),
  car('BMW', 'M340i xDrive Touring', 2024, ['kombi'], 374, 500, 73900, '3.0L Turbo R6', 4.6, 250, 5, 5, 1810, 'BMW M340i Touring G21', 'Deutschland', 'Allrad', 'Benzin'),
  car('Audi', 'A4 Avant 45 TFSI', 2024, ['kombi'], 265, 370, 52900, '2.0L Turbo', 5.7, 250, 5, 5, 1640, 'Audi A4 Avant B9', 'Deutschland', 'Allrad', 'Benzin'),
  car('Audi', 'A6 Avant e-tron', 2025, ['kombi', 'elektro'], 476, 800, 75900, '2 Elektromotoren', 4.1, 210, 5, 5, 2180, 'Audi A6 Avant e-tron', 'Deutschland', 'Allrad', 'Elektro'),
  car('Mercedes-Benz', 'C 300 e T-Modell', 2024, ['kombi'], 313, 550, 63300, '2.0L Hybrid', 6.2, 240, 5, 5, 2045, 'Mercedes-Benz C-Class estate S206', 'Deutschland', 'Hinterrad', 'Hybrid'),
  car('Mercedes-Benz', 'CLA 250 Shooting Brake', 2024, ['kombi'], 224, 350, 48900, '2.0L Turbo', 6.9, 250, 5, 5, 1595, 'Mercedes-Benz CLA Shooting Brake X118', 'Deutschland', 'Vorderrad', 'Benzin'),
  car('Skoda', 'Octavia RS Combi', 2024, ['kombi'], 265, 370, 43900, '2.0L Turbo', 6.5, 250, 5, 5, 1580, 'Skoda Octavia RS Combi', 'Tschechien', 'Vorderrad', 'Benzin'),
  car('Volkswagen', 'Golf Variant R', 2024, ['kombi'], 320, 420, 55200, '2.0L Turbo', 4.9, 270, 5, 5, 1610, 'Volkswagen Golf R Variant Mk8', 'Deutschland', 'Allrad', 'Benzin'),
  car('Peugeot', '508 SW PSE', 2024, ['kombi'], 360, 520, 69000, '1.6L Hybrid', 5.2, 250, 5, 5, 1850, 'Peugeot 508 SW PSE', 'Frankreich', 'Allrad', 'Hybrid'),
  car('Subaru', 'Outback 2.5i', 2024, ['kombi', 'suv'], 169, 252, 43900, '2.5L Boxer', 10.2, 193, 5, 5, 1687, 'Subaru Outback sixth generation', 'Japan', 'Allrad', 'Benzin'),

  car('Volkswagen', 'ID.7 GTX', 2024, ['limousine', 'elektro'], 340, 545, 63900, '2 Elektromotoren', 5.4, 180, 5, 5, 2190, 'Volkswagen ID.7 GTX', 'Deutschland', 'Allrad', 'Elektro'),
  car('Volkswagen', 'ID. Buzz Pro', 2024, ['van', 'elektro'], 286, 550, 64900, 'Elektromotor', 7.9, 160, 5, 5, 2470, 'Volkswagen ID. Buzz', 'Deutschland', 'Hinterrad', 'Elektro'),
  car('Renault', 'Scenic E-Tech', 2024, ['suv', 'elektro'], 220, 300, 44900, 'Elektromotor', 7.9, 170, 5, 5, 1852, 'Renault Scenic E-Tech electric', 'Frankreich', 'Vorderrad', 'Elektro'),
  car('Peugeot', 'e-3008', 2024, ['suv', 'elektro'], 210, 345, 48900, 'Elektromotor', 8.8, 170, 5, 5, 2110, 'Peugeot e-3008', 'Frankreich', 'Vorderrad', 'Elektro'),
  car('Nissan', 'Ariya e-4ORCE', 2024, ['suv', 'elektro'], 394, 600, 65900, '2 Elektromotoren', 5.1, 200, 5, 5, 2240, 'Nissan Ariya e-4ORCE', 'Japan', 'Allrad', 'Elektro'),
  car('Ford', 'Explorer Electric AWD', 2024, ['suv', 'elektro'], 340, 545, 52900, '2 Elektromotoren', 5.3, 180, 5, 5, 2160, 'Ford Explorer EV Europe', 'USA', 'Allrad', 'Elektro'),
  car('BYD', 'Seal Excellence AWD', 2024, ['limousine', 'elektro'], 530, 670, 50990, '2 Elektromotoren', 3.8, 180, 5, 4, 2185, 'BYD Seal electric car', 'China', 'Allrad', 'Elektro'),
  car('BYD', 'Seal U DM-i', 2024, ['suv'], 218, 300, 39900, '1.5L Hybrid', 8.9, 170, 5, 5, 1940, 'BYD Seal U', 'China', 'Vorderrad', 'Hybrid'),
  car('MG', 'MG4 XPower', 2024, ['limousine', 'elektro'], 435, 600, 44990, '2 Elektromotoren', 3.8, 200, 5, 5, 1803, 'MG4 XPower', 'China', 'Allrad', 'Elektro'),
  car('Cupra', 'Born VZ', 2024, ['limousine', 'elektro'], 326, 545, 52900, 'Elektromotor', 5.7, 200, 5, 5, 1999, 'Cupra Born VZ', 'Spanien', 'Hinterrad', 'Elektro'),
  car('Smart', '#1 Brabus', 2024, ['suv', 'elektro'], 428, 543, 48900, '2 Elektromotoren', 3.9, 180, 5, 5, 1900, 'Smart #1 Brabus', 'Deutschland', 'Allrad', 'Elektro'),
  car('Smart', '#3 Brabus', 2024, ['suv', 'elektro'], 428, 543, 50900, '2 Elektromotoren', 3.7, 180, 5, 5, 1910, 'Smart #3 Brabus', 'Deutschland', 'Allrad', 'Elektro'),
  car('MINI', 'Cooper SE', 2024, ['limousine', 'elektro'], 218, 330, 36900, 'Elektromotor', 6.7, 170, 4, 3, 1605, 'MINI Cooper SE 2024', 'Großbritannien', 'Vorderrad', 'Elektro'),
  car('Honda', 'e:Ny1', 2024, ['suv', 'elektro'], 204, 310, 46900, 'Elektromotor', 7.6, 160, 5, 5, 1730, 'Honda e:Ny1', 'Japan', 'Vorderrad', 'Elektro'),
  car('Opel', 'Astra Electric', 2024, ['limousine', 'elektro'], 156, 270, 42900, 'Elektromotor', 9.2, 170, 5, 5, 1679, 'Opel Astra Electric', 'Deutschland', 'Vorderrad', 'Elektro'),
  car('Abarth', '500e Turismo', 2024, ['limousine', 'elektro'], 155, 235, 38900, 'Elektromotor', 7.0, 155, 4, 3, 1410, 'Abarth 500e', 'Italien', 'Vorderrad', 'Elektro'),
  car('Rolls-Royce', 'Spectre', 2024, ['coupe', 'elektro'], 585, 900, 390000, '2 Elektromotoren', 4.5, 250, 4, 2, 2890, 'Rolls-Royce Spectre', 'Großbritannien', 'Allrad', 'Elektro'),
  car('Maserati', 'GranTurismo Folgore', 2024, ['coupe', 'sportwagen', 'elektro'], 761, 1350, 210000, '3 Elektromotoren', 2.7, 320, 4, 2, 2260, 'Maserati GranTurismo Folgore', 'Italien', 'Allrad', 'Elektro'),
  car('Chevrolet', 'Silverado EV RST', 2024, ['pickup', 'elektro'], 754, 1064, 96900, '2 Elektromotoren', 4.5, 180, 5, 4, 3900, 'Chevrolet Silverado EV RST', 'USA', 'Allrad', 'Elektro'),
  car('Ford', 'F-150 Lightning Platinum', 2024, ['pickup', 'elektro'], 580, 1050, 92000, '2 Elektromotoren', 4.0, 180, 5, 4, 3120, 'Ford F-150 Lightning Platinum', 'USA', 'Allrad', 'Elektro'),

  car('Mercedes-Benz', 'EQV 300', 2024, ['van', 'elektro'], 204, 365, 74900, 'Elektromotor', 12.1, 160, 7, 5, 2720, 'Mercedes-Benz EQV', 'Deutschland', 'Vorderrad', 'Elektro'),
  car('Mercedes-Benz', 'Sprinter Tourer 319 CDI', 2024, ['van'], 190, 450, 69900, '2.0L Diesel', 11.5, 160, 9, 5, 2800, 'Mercedes-Benz Sprinter Tourer', 'Deutschland', 'Hinterrad', 'Diesel'),
  car('Ford', 'Tourneo Custom PHEV', 2024, ['van'], 233, 390, 59500, '2.5L Hybrid', 9.0, 175, 8, 5, 2450, 'Ford Tourneo Custom PHEV', 'USA', 'Vorderrad', 'Hybrid'),
  car('Renault', 'Espace E-Tech', 2024, ['van', 'suv'], 200, 205, 48900, '1.2L Hybrid', 8.8, 175, 7, 5, 1680, 'Renault Espace E-Tech full hybrid', 'Frankreich', 'Vorderrad', 'Hybrid'),
  car('Dacia', 'Jogger Hybrid 140', 2024, ['van'], 140, 205, 25900, '1.6L Hybrid', 10.1, 167, 7, 5, 1435, 'Dacia Jogger Hybrid', 'Rumänien', 'Vorderrad', 'Hybrid'),
  car('Hyundai', 'Staria 2.2 CRDi', 2024, ['van'], 177, 430, 48900, '2.2L Diesel', 12.4, 185, 9, 5, 2367, 'Hyundai Staria', 'Südkorea', 'Vorderrad', 'Diesel'),
  car('Kia', 'Carnival SX Prestige', 2024, ['van'], 290, 355, 47000, '3.5L V6', 7.4, 190, 8, 5, 2100, 'Kia Carnival KA4', 'Südkorea', 'Vorderrad', 'Benzin'),
  car('Toyota', 'Proace Verso', 2024, ['van'], 180, 400, 56000, '2.0L Diesel', 10.2, 185, 8, 5, 1970, 'Toyota Proace Verso', 'Japan', 'Vorderrad', 'Diesel'),

  car('Ford', 'Ranger Raptor', 2024, ['pickup'], 292, 491, 78900, '3.0L Biturbo V6', 7.9, 180, 5, 4, 2454, 'Ford Ranger Raptor 2024', 'USA', 'Allrad', 'Benzin'),
  car('Chevrolet', 'Colorado ZR2', 2024, ['pickup'], 314, 583, 48900, '2.7L Turbo', 7.2, 180, 5, 4, 2200, 'Chevrolet Colorado ZR2 2024', 'USA', 'Allrad', 'Benzin'),
  car('GMC', 'Canyon AT4X', 2024, ['pickup'], 314, 583, 56000, '2.7L Turbo', 7.2, 180, 5, 4, 2250, 'GMC Canyon AT4X', 'USA', 'Allrad', 'Benzin'),
  car('Toyota', 'Tacoma TRD Pro', 2024, ['pickup'], 326, 630, 62000, '2.4L Hybrid Turbo', 7.0, 175, 5, 4, 2370, 'Toyota Tacoma TRD Pro 2024', 'Japan', 'Allrad', 'Hybrid'),
  car('Nissan', 'Frontier Pro-4X', 2024, ['pickup'], 314, 381, 42900, '3.8L V6', 7.5, 180, 5, 4, 2150, 'Nissan Frontier Pro-4X', 'Japan', 'Allrad', 'Benzin'),
  car('Jeep', 'Gladiator Rubicon', 2024, ['pickup'], 289, 353, 57900, '3.6L V6', 8.6, 160, 5, 4, 2300, 'Jeep Gladiator Rubicon', 'USA', 'Allrad', 'Benzin'),
  car('Isuzu', 'D-Max V-Cross', 2024, ['pickup'], 163, 360, 45900, '1.9L Diesel', 12.7, 180, 5, 4, 2055, 'Isuzu D-Max V-Cross', 'Japan', 'Allrad', 'Diesel'),
  car('Mitsubishi', 'Triton Athlete', 2024, ['pickup'], 204, 470, 45900, '2.4L Diesel', 10.5, 180, 5, 4, 2100, 'Mitsubishi Triton 2024', 'Japan', 'Allrad', 'Diesel'),
  car('Mazda', 'BT-50 Thunder', 2024, ['pickup'], 190, 450, 48900, '3.0L Diesel', 10.7, 180, 5, 4, 2110, 'Mazda BT-50 Thunder', 'Japan', 'Allrad', 'Diesel'),
  car('Tesla', 'Cybertruck Cyberbeast', 2024, ['pickup', 'elektro'], 845, 1396, 99990, '3 Elektromotoren', 2.7, 209, 5, 4, 3104, 'Tesla Cybertruck Cyberbeast', 'USA', 'Allrad', 'Elektro'),
  car('GMC', 'Hummer EV Pickup', 2024, ['pickup', 'elektro'], 1014, 1627, 110000, '3 Elektromotoren', 3.3, 170, 5, 4, 4111, 'GMC Hummer EV Pickup', 'USA', 'Allrad', 'Elektro'),
  car('Chevrolet', 'Silverado 1500 ZR2', 2024, ['pickup'], 426, 624, 72000, '6.2L V8', 6.5, 180, 5, 4, 2520, 'Chevrolet Silverado 1500 ZR2', 'USA', 'Allrad', 'Benzin'),
];

function imageForCar(item) {
  const alt = `${item.brand} ${item.model}`;
  return {
    src: `assets/cars/${item.id}-960.webp`,
    srcset: `assets/cars/${item.id}-480.webp 480w, assets/cars/${item.id}-960.webp 960w`,
    width: 960,
    height: 600,
    alt,
    credit: 'Bildnachweis siehe image-credits.html',
    licenseUrl: 'image-credits.html',
    sourceUrl: 'image-credits.html',
  };
}

const merged = [...existing, ...additions].map(item => ({
  ...item,
  image: imageForCar(item),
}));

const ids = new Set();
for (const item of merged) {
  if (ids.has(item.id)) {
    throw new Error(`Duplicate car id: ${item.id}`);
  }
  ids.add(item.id);
}

if (merged.length !== 200) {
  throw new Error(`Expected 200 cars, got ${merged.length}`);
}

const output = `// AutoMatch - Car Database\n// 200 cars with full specs and local image metadata\n\nconst CARS = ${JSON.stringify(merged, null, 2)};\n\n// Category display names (German)\nconst CATEGORY_LABELS = {\n  coupe: 'Coupé',\n  cabrio: 'Cabrio',\n  suv: 'SUV',\n  sportwagen: 'Sportwagen',\n  limousine: 'Limousine',\n  kombi: 'Kombi',\n  elektro: 'Elektro',\n  van: 'Van',\n  pickup: 'Pickup',\n};\n\n// All unique categories\nconst ALL_CATEGORIES = ['coupe', 'cabrio', 'suv', 'sportwagen', 'limousine', 'kombi', 'elektro', 'van', 'pickup'];\n`;

fs.writeFileSync(carsPath, output, 'utf8');

console.log(`Wrote ${merged.length} cars to ${carsPath}`);
