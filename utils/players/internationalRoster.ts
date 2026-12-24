// --- playerTypes ---
export interface RawPlayerData {
    id: string;
    name: string;
    age: number;
    nationality: string;
    role: string;
    batting: number;
    bowling: number;
    style: string;
    isForeign: boolean;
    isEmerging?: boolean;
    battingOrderRange?: string;
    bowlingHand?: 'R' | 'L';
    bowlingStyleLabel?: string;
    pos?: string;
    weakness?: string;
    traits?: string[];
}

// --- internationalRosterPart1 ---
// Part 1: West Indies (15), Sri Lanka (15), South Africa (15), England (15), Australia (15), New Zealand (15)
// Total: 90 national foreign players (replaces previous Part 1 foreign roster).
export const RAW_INTERNATIONAL_PART1: RawPlayerData[] = [
    // 🇯🇲 WEST INDIES (15)
    { id: 'int-wi-4', name: 'O. Daniels', age: 27, nationality: 'West Indies', role: 'BT', batting: 71, bowling: 14, style: 'N', isForeign: true, pos: 'OP' },
    { id: 'int-wi-5', name: 'R. Harewood', age: 25, nationality: 'West Indies', role: 'BT', batting: 69, bowling: 12, style: 'A', isForeign: true },
    { id: 'int-wi-6', name: 'T. Beckford', age: 26, nationality: 'West Indies', role: 'BT', batting: 67, bowling: 10, style: 'N', isForeign: true },
    { id: 'int-wi-7', name: 'V. Rampersad', age: 28, nationality: 'West Indies', role: 'BT', batting: 64, bowling: 16, style: 'D', isForeign: true },
    { id: 'int-wi-8', name: 'G. Dalrymple', age: 27, nationality: 'West Indies', role: 'WK', batting: 66, bowling: 74, style: 'N', isForeign: true },
    { id: 'int-wi-9', name: 'H. Pinnock', age: 26, nationality: 'West Indies', role: 'AR', batting: 62, bowling: 64, style: 'N', isForeign: true, traits: ['mv'] },
    { id: 'int-wi-10', name: 'B. Seaforth', age: 29, nationality: 'West Indies', role: 'AR', batting: 58, bowling: 66, style: 'D', isForeign: true, traits: ['os'] },
    { id: 'int-wi-11', name: 'C. Wilkinson', age: 24, nationality: 'West Indies', role: 'AR', batting: 66, bowling: 60, style: 'N', isForeign: true, traits: ['m'] },
    { id: 'int-wi-12', name: 'AA. Ramdeen', age: 28, nationality: 'West Indies', role: 'SB', batting: 38, bowling: 70, style: 'N', isForeign: true, traits: ['os'] },
    { id: 'int-wi-13', name: 'J. Sookdeo', age: 25, nationality: 'West Indies', role: 'SB', batting: 36, bowling: 68, style: 'D', isForeign: true, traits: ['laos'] },
    { id: 'int-wi-14', name: 'D. Blackman', age: 26, nationality: 'West Indies', role: 'BL', batting: 26, bowling: 76, style: 'A', isForeign: true, traits: ['fb'] },
    { id: 'int-wi-15', name: 'M. Greaves', age: 24, nationality: 'West Indies', role: 'BL', batting: 24, bowling: 73, style: 'N', isForeign: true, traits: ['mv'] },
    { id: 'int-wi-16', name: 'K. Straker', age: 27, nationality: 'West Indies', role: 'BL', batting: 22, bowling: 79, style: 'N', isForeign: true, traits: ['fbs'] },
    { id: 'int-wi-17', name: 'T. Haynesworth', age: 29, nationality: 'West Indies', role: 'BL', batting: 25, bowling: 71, style: 'D', isForeign: true, traits: ['fb'] },
    { id: 'int-wi-18', name: 'G. Alleyne', age: 23, nationality: 'West Indies', role: 'BL', batting: 27, bowling: 70, style: 'N', isForeign: true, traits: ['m'] },

    // 🇱🇰 SRI LANKA (15)
    { id: 'int-sl-3', name: 'D. Ranasinghe', age: 26, nationality: 'Sri Lanka', role: 'BT', batting: 71, bowling: 14, style: 'A', isForeign: true, pos: 'OP' },
    { id: 'int-sl-4', name: 'U. Weerakoon', age: 28, nationality: 'Sri Lanka', role: 'BT', batting: 69, bowling: 12, style: 'N', isForeign: true },
    { id: 'int-sl-5', name: 'B. Ekanayake', age: 25, nationality: 'Sri Lanka', role: 'BT', batting: 67, bowling: 10, style: 'D', isForeign: true },
    { id: 'int-sl-6', name: 'G. Liyanage', age: 27, nationality: 'Sri Lanka', role: 'BT', batting: 65, bowling: 16, style: 'N', isForeign: true },
    { id: 'int-sl-7', name: 'H. Wijesekara', age: 26, nationality: 'Sri Lanka', role: 'WK', batting: 64, bowling: 74, style: 'N', isForeign: true },
    { id: 'int-sl-8', name: 'V. Amarasena', age: 29, nationality: 'Sri Lanka', role: 'AR', batting: 62, bowling: 64, style: 'N', isForeign: true, traits: ['os'] },
    { id: 'int-sl-9', name: 'E. Gamage', age: 24, nationality: 'Sri Lanka', role: 'AR', batting: 60, bowling: 62, style: 'A', isForeign: true, traits: ['ls'] },
    { id: 'int-sl-10', name: 'O. Ratnayake', age: 28, nationality: 'Sri Lanka', role: 'AR', batting: 57, bowling: 65, style: 'D', isForeign: true, traits: ['mv'] },
    { id: 'int-sl-11', name: 'Y. Welagedara', age: 27, nationality: 'Sri Lanka', role: 'SB', batting: 38, bowling: 71, style: 'N', isForeign: true, traits: ['os'] },
    { id: 'int-sl-12', name: 'F. Ilangakoon', age: 25, nationality: 'Sri Lanka', role: 'SB', batting: 36, bowling: 69, style: 'D', isForeign: true, traits: ['laos'] },
    { id: 'int-sl-13', name: 'P. Dissanayake', age: 26, nationality: 'Sri Lanka', role: 'BL', batting: 26, bowling: 77, style: 'A', isForeign: true, traits: ['fbs'] },
    { id: 'int-sl-14', name: 'Z. Hettiarachchi', age: 24, nationality: 'Sri Lanka', role: 'BL', batting: 24, bowling: 74, style: 'N', isForeign: true, traits: ['fb'] },
    { id: 'int-sl-15', name: 'W. Jayakody', age: 29, nationality: 'Sri Lanka', role: 'BL', batting: 23, bowling: 72, style: 'D', isForeign: true, traits: ['mv'] },
    { id: 'int-sl-16', name: 'A. Kodikara', age: 25, nationality: 'Sri Lanka', role: 'BL', batting: 27, bowling: 70, style: 'N', isForeign: true, traits: ['fb'] },
    { id: 'int-sl-17', name: 'N. Weerasinghe', age: 23, nationality: 'Sri Lanka', role: 'BL', batting: 25, bowling: 69, style: 'N', isForeign: true, traits: ['m'] },

    // 🇿🇦 SOUTH AFRICA (15)
    { id: 'int-sa-3', name: 'C. Vermeulen', age: 27, nationality: 'South Africa', role: 'BT', batting: 73, bowling: 16, style: 'A', isForeign: true, pos: 'OP' },
    { id: 'int-sa-4', name: 'D. Smuts', age: 29, nationality: 'South Africa', role: 'BT', batting: 70, bowling: 12, style: 'N', isForeign: true },
    { id: 'int-sa-5', name: 'M. Jooste', age: 25, nationality: 'South Africa', role: 'BT', batting: 68, bowling: 14, style: 'N', isForeign: true },
    { id: 'int-sa-6', name: 'B. Landman', age: 26, nationality: 'South Africa', role: 'BT', batting: 66, bowling: 10, style: 'D', isForeign: true },
    { id: 'int-sa-7', name: 'R. Grobler', age: 28, nationality: 'South Africa', role: 'WK', batting: 67, bowling: 75, style: 'N', isForeign: true },
    { id: 'int-sa-8', name: 'F. Delport', age: 27, nationality: 'South Africa', role: 'AR', batting: 64, bowling: 62, style: 'N', isForeign: true, traits: ['mv'] },
    { id: 'int-sa-9', name: 'G. Lombard', age: 24, nationality: 'South Africa', role: 'AR', batting: 60, bowling: 65, style: 'A', isForeign: true, traits: ['fb'] },
    { id: 'int-sa-10', name: 'H. Roux', age: 28, nationality: 'South Africa', role: 'AR', batting: 57, bowling: 63, style: 'D', isForeign: true, traits: ['os'] },
    { id: 'int-sa-11', name: 'N. Moodley', age: 26, nationality: 'South Africa', role: 'SB', batting: 39, bowling: 71, style: 'N', isForeign: true, traits: ['laos'] },
    { id: 'int-sa-12', name: 'V. Padayachee', age: 25, nationality: 'South Africa', role: 'SB', batting: 37, bowling: 68, style: 'D', isForeign: true, traits: ['lac'] },
    { id: 'int-sa-13', name: 'A. Engelbrecht', age: 26, nationality: 'South Africa', role: 'BL', batting: 25, bowling: 81, style: 'A', isForeign: true, traits: ['fbs'] },
    { id: 'int-sa-14', name: 'B. Kotze', age: 24, nationality: 'South Africa', role: 'BL', batting: 24, bowling: 77, style: 'N', isForeign: true, traits: ['fb'] },
    { id: 'int-sa-15', name: 'C. Truter', age: 28, nationality: 'South Africa', role: 'BL', batting: 26, bowling: 75, style: 'D', isForeign: true, traits: ['mv'] },
    { id: 'int-sa-16', name: 'D. Visser', age: 25, nationality: 'South Africa', role: 'BL', batting: 23, bowling: 73, style: 'N', isForeign: true, traits: ['fb'] },
    { id: 'int-sa-17', name: 'E. Wessels', age: 23, nationality: 'South Africa', role: 'BL', batting: 27, bowling: 71, style: 'N', isForeign: true, traits: ['m'] },

    // 🏴 ENGLAND (15)
    { id: 'int-en-3', name: 'G. Hartley', age: 26, nationality: 'England', role: 'BT', batting: 72, bowling: 16, style: 'A', isForeign: true, pos: 'OP' },
    { id: 'int-en-4', name: 'I. Whitfield', age: 28, nationality: 'England', role: 'BT', batting: 70, bowling: 12, style: 'N', isForeign: true },
    { id: 'int-en-5', name: 'K. Gresham', age: 25, nationality: 'England', role: 'BT', batting: 68, bowling: 15, style: 'N', isForeign: true },
    { id: 'int-en-6', name: 'M. Ellerby', age: 27, nationality: 'England', role: 'BT', batting: 66, bowling: 10, style: 'D', isForeign: true },
    { id: 'int-en-7', name: 'P. Thornley', age: 28, nationality: 'England', role: 'WK', batting: 66, bowling: 75, style: 'N', isForeign: true },
    { id: 'int-en-8', name: 'R. Pickering', age: 26, nationality: 'England', role: 'AR', batting: 64, bowling: 63, style: 'N', isForeign: true, traits: ['mv'] },
    { id: 'int-en-9', name: 'S. Hallam', age: 24, nationality: 'England', role: 'AR', batting: 60, bowling: 66, style: 'A', isForeign: true, traits: ['fb'] },
    { id: 'int-en-10', name: 'T. Brindle', age: 29, nationality: 'England', role: 'AR', batting: 58, bowling: 64, style: 'D', isForeign: true, traits: ['os'] },
    { id: 'int-en-11', name: 'U. Fothergill', age: 27, nationality: 'England', role: 'SB', batting: 39, bowling: 72, style: 'N', isForeign: true, traits: ['ls'] },
    { id: 'int-en-12', name: 'V. Cragg', age: 25, nationality: 'England', role: 'SB', batting: 36, bowling: 69, style: 'D', isForeign: true, traits: ['laos'] },
    { id: 'int-en-13', name: 'W. Hollis', age: 26, nationality: 'England', role: 'BL', batting: 26, bowling: 83, style: 'A', isForeign: true, traits: ['fbs'] },
    { id: 'int-en-14', name: 'L. Atherley', age: 25, nationality: 'England', role: 'BL', batting: 25, bowling: 79, style: 'N', isForeign: true, traits: ['fb'] },
    { id: 'int-en-15', name: 'Y. Marlow', age: 28, nationality: 'England', role: 'BL', batting: 28, bowling: 76, style: 'D', isForeign: true, traits: ['mv'] },
    { id: 'int-en-16', name: 'Z. Tennant', age: 24, nationality: 'England', role: 'BL', batting: 24, bowling: 74, style: 'N', isForeign: true, traits: ['fb'] },
    { id: 'int-en-17', name: 'E. Kingsford', age: 23, nationality: 'England', role: 'BL', batting: 29, bowling: 72, style: 'N', isForeign: true, traits: ['m'] },

    // 🇦🇺 AUSTRALIA (15)
    { id: 'int-au-11', name: 'C. Harcourt', age: 26, nationality: 'Australia', role: 'BT', batting: 73, bowling: 14, style: 'A', isForeign: true, pos: 'OP' },
    { id: 'int-au-12', name: 'D. Tolland', age: 28, nationality: 'Australia', role: 'BT', batting: 70, bowling: 12, style: 'N', isForeign: true },
    { id: 'int-au-13', name: 'E. Grayson', age: 25, nationality: 'Australia', role: 'BT', batting: 68, bowling: 16, style: 'N', isForeign: true },
    { id: 'int-au-14', name: 'F. Ballard', age: 27, nationality: 'Australia', role: 'BT', batting: 66, bowling: 10, style: 'D', isForeign: true },
    { id: 'int-au-15', name: 'G. Pritchard', age: 28, nationality: 'Australia', role: 'WK', batting: 66, bowling: 74, style: 'N', isForeign: true },
    { id: 'int-au-16', name: 'H. Kellerman', age: 26, nationality: 'Australia', role: 'AR', batting: 63, bowling: 62, style: 'N', isForeign: true, traits: ['mv'] },
    { id: 'int-au-17', name: 'I. Dunstan', age: 24, nationality: 'Australia', role: 'AR', batting: 60, bowling: 66, style: 'A', isForeign: true, traits: ['fb'] },
    { id: 'int-au-18', name: 'J. Mackay', age: 29, nationality: 'Australia', role: 'AR', batting: 57, bowling: 63, style: 'D', isForeign: true, traits: ['os'] },
    { id: 'int-au-19', name: 'K. Zeller', age: 27, nationality: 'Australia', role: 'SB', batting: 40, bowling: 71, style: 'N', isForeign: true, traits: ['ls'] },
    { id: 'int-au-20', name: 'L. Brennan', age: 25, nationality: 'Australia', role: 'SB', batting: 37, bowling: 68, style: 'D', isForeign: true, traits: ['os'] },
    { id: 'int-au-21', name: 'M. Strachan', age: 26, nationality: 'Australia', role: 'BL', batting: 25, bowling: 82, style: 'A', isForeign: true, traits: ['fbs'] },
    { id: 'int-au-22', name: 'N. Hartigan', age: 24, nationality: 'Australia', role: 'BL', batting: 24, bowling: 78, style: 'N', isForeign: true, traits: ['fb'] },
    { id: 'int-au-23', name: 'O. Gallagher', age: 28, nationality: 'Australia', role: 'BL', batting: 27, bowling: 75, style: 'D', isForeign: true, traits: ['mv'] },
    { id: 'int-au-24', name: 'P. Tregear', age: 25, nationality: 'Australia', role: 'BL', batting: 26, bowling: 73, style: 'N', isForeign: true, traits: ['fb'] },
    { id: 'int-au-25', name: 'Q. Hannaford', age: 23, nationality: 'Australia', role: 'BL', batting: 28, bowling: 71, style: 'N', isForeign: true, traits: ['m'] },

    // 🇳🇿 NEW ZEALAND (15)
    { id: 'int-nz-6', name: 'A. Carrick', age: 27, nationality: 'New Zealand', role: 'BT', batting: 72, bowling: 14, style: 'A', isForeign: true, pos: 'OP' },
    { id: 'int-nz-7', name: 'B. Tomoana', age: 28, nationality: 'New Zealand', role: 'BT', batting: 69, bowling: 12, style: 'N', isForeign: true },
    { id: 'int-nz-8', name: 'C. Hemi', age: 25, nationality: 'New Zealand', role: 'BT', batting: 67, bowling: 16, style: 'N', isForeign: true },
    { id: 'int-nz-9', name: 'D. Wiremu', age: 26, nationality: 'New Zealand', role: 'BT', batting: 65, bowling: 10, style: 'D', isForeign: true },
    { id: 'int-nz-10', name: 'E. Pomare', age: 27, nationality: 'New Zealand', role: 'WK', batting: 65, bowling: 73, style: 'N', isForeign: true },
    { id: 'int-nz-11', name: 'F. Kereama', age: 26, nationality: 'New Zealand', role: 'AR', batting: 62, bowling: 63, style: 'N', isForeign: true, traits: ['mv'] },
    { id: 'int-nz-12', name: 'G. Hapimana', age: 25, nationality: 'New Zealand', role: 'AR', batting: 59, bowling: 65, style: 'D', isForeign: true, traits: ['os'] },
    { id: 'int-nz-13', name: 'H. Ngata', age: 28, nationality: 'New Zealand', role: 'AR', batting: 60, bowling: 60, style: 'A', isForeign: true, traits: ['m'] },
    { id: 'int-nz-14', name: 'I. Reweti', age: 26, nationality: 'New Zealand', role: 'SB', batting: 38, bowling: 70, style: 'N', isForeign: true, traits: ['laos'] },
    { id: 'int-nz-15', name: 'J. Aperahama', age: 24, nationality: 'New Zealand', role: 'SB', batting: 36, bowling: 67, style: 'D', isForeign: true, traits: ['ls'] },
    { id: 'int-nz-16', name: 'K. Tuhoe', age: 26, nationality: 'New Zealand', role: 'BL', batting: 25, bowling: 80, style: 'A', isForeign: true, traits: ['fbs'] },
    { id: 'int-nz-17', name: 'L. Mahuta', age: 25, nationality: 'New Zealand', role: 'BL', batting: 26, bowling: 76, style: 'N', isForeign: true, traits: ['fb'] },
    { id: 'int-nz-18', name: 'M. Parata', age: 28, nationality: 'New Zealand', role: 'BL', batting: 24, bowling: 73, style: 'D', isForeign: true, traits: ['mv'] },
    { id: 'int-nz-19', name: 'N. Kingi', age: 24, nationality: 'New Zealand', role: 'BL', batting: 27, bowling: 71, style: 'N', isForeign: true, traits: ['fb'] },
    { id: 'int-nz-20', name: 'O. Tamati', age: 23, nationality: 'New Zealand', role: 'BL', batting: 28, bowling: 69, style: 'N', isForeign: true, traits: ['m'] },
];

// --- internationalRosterPart2 ---
// Part 2: Bangladesh (15), Ireland (15), Zimbabwe (15), and 8 Associate Nations (5 each = 40)
// Total: 85 foreign players (replaces previous Part 2 foreign roster).
export const RAW_INTERNATIONAL_PART2: RawPlayerData[] = [
    // 🇧🇩 BANGLADESH (15)
    { id: 'int-ban-1', name: 'Arif Sarder', age: 26, nationality: 'Bangladesh', role: 'BT', batting: 70, bowling: 16, style: 'A', isForeign: true, pos: 'OP' },
    { id: 'int-ban-2', name: 'Belal Khondokar', age: 27, nationality: 'Bangladesh', role: 'BT', batting: 68, bowling: 14, style: 'N', isForeign: true },
    { id: 'int-ban-3', name: 'Dipu Talukder', age: 25, nationality: 'Bangladesh', role: 'BT', batting: 66, bowling: 12, style: 'N', isForeign: true },
    { id: 'int-ban-4', name: 'Emon Biswas', age: 26, nationality: 'Bangladesh', role: 'BT', batting: 64, bowling: 10, style: 'D', isForeign: true },
    { id: 'int-ban-5', name: 'Faisal Munshi', age: 27, nationality: 'Bangladesh', role: 'WK', batting: 64, bowling: 72, style: 'N', isForeign: true },
    { id: 'int-ban-6', name: 'Golam Sheikh', age: 26, nationality: 'Bangladesh', role: 'AR', batting: 62, bowling: 64, style: 'N', isForeign: true, traits: ['os'] },
    { id: 'int-ban-7', name: 'Habib Ahmed', age: 25, nationality: 'Bangladesh', role: 'AR', batting: 60, bowling: 62, style: 'A', isForeign: true, traits: ['laos'] },
    { id: 'int-ban-8', name: 'Iqbal Majumder', age: 28, nationality: 'Bangladesh', role: 'AR', batting: 57, bowling: 60, style: 'D', isForeign: true, traits: ['mv'] },
    { id: 'int-ban-9', name: 'Jahid Pramanik', age: 26, nationality: 'Bangladesh', role: 'SB', batting: 40, bowling: 71, style: 'N', isForeign: true, traits: ['laos'] },
    { id: 'int-ban-10', name: 'Kamrul Bhuiyan', age: 24, nationality: 'Bangladesh', role: 'SB', batting: 37, bowling: 68, style: 'D', isForeign: true, traits: ['os'] },
    { id: 'int-ban-11', name: 'Lutfor Mondol', age: 26, nationality: 'Bangladesh', role: 'BL', batting: 26, bowling: 77, style: 'A', isForeign: true, traits: ['fbs'] },
    { id: 'int-ban-12', name: 'Masud Parvez', age: 25, nationality: 'Bangladesh', role: 'BL', batting: 25, bowling: 75, style: 'N', isForeign: true, traits: ['fb'] },
    { id: 'int-ban-13', name: 'Nasir Gazi', age: 28, nationality: 'Bangladesh', role: 'BL', batting: 24, bowling: 73, style: 'D', isForeign: true, traits: ['mv'] },
    { id: 'int-ban-14', name: 'Omar Faruque', age: 24, nationality: 'Bangladesh', role: 'BL', batting: 27, bowling: 71, style: 'N', isForeign: true, traits: ['fb'] },
    { id: 'int-ban-15', name: 'Parvez Sikder', age: 23, nationality: 'Bangladesh', role: 'BL', batting: 23, bowling: 70, style: 'N', isForeign: true, traits: ['m'] },

    // 🇮🇪 IRELAND (15)
    { id: 'int-ire-1', name: 'Gavin Delaney', age: 26, nationality: 'Ireland', role: 'BT', batting: 70, bowling: 16, style: 'A', isForeign: true, pos: 'OP' },
    { id: 'int-ire-2', name: 'Hugh Brennan', age: 28, nationality: 'Ireland', role: 'BT', batting: 68, bowling: 14, style: 'N', isForeign: true },
    { id: 'int-ire-3', name: 'Ian Fitzgerald', age: 25, nationality: 'Ireland', role: 'BT', batting: 66, bowling: 12, style: 'N', isForeign: true },
    { id: 'int-ire-4', name: 'Jack Moran', age: 26, nationality: 'Ireland', role: 'BT', batting: 64, bowling: 10, style: 'D', isForeign: true },
    { id: 'int-ire-5', name: 'Kieran Lynch', age: 27, nationality: 'Ireland', role: 'WK', batting: 64, bowling: 72, style: 'N', isForeign: true },
    { id: 'int-ire-6', name: 'Liam Costello', age: 26, nationality: 'Ireland', role: 'AR', batting: 62, bowling: 64, style: 'N', isForeign: true, traits: ['mv'] },
    { id: 'int-ire-7', name: 'Martin Cahill', age: 25, nationality: 'Ireland', role: 'AR', batting: 60, bowling: 62, style: 'A', isForeign: true, traits: ['fb'] },
    { id: 'int-ire-8', name: 'Niall Gorman', age: 28, nationality: 'Ireland', role: 'AR', batting: 57, bowling: 60, style: 'D', isForeign: true, traits: ['os'] },
    { id: 'int-ire-9', name: 'Oisin Tierney', age: 26, nationality: 'Ireland', role: 'SB', batting: 39, bowling: 70, style: 'N', isForeign: true, traits: ['ls'] },
    { id: 'int-ire-10', name: 'Padraig Dunne', age: 24, nationality: 'Ireland', role: 'SB', batting: 36, bowling: 67, style: 'D', isForeign: true, traits: ['laos'] },
    { id: 'int-ire-11', name: 'Quinn Rafferty', age: 26, nationality: 'Ireland', role: 'BL', batting: 26, bowling: 76, style: 'A', isForeign: true, traits: ['fbs'] },
    { id: 'int-ire-12', name: 'Rory Sheehan', age: 25, nationality: 'Ireland', role: 'BL', batting: 25, bowling: 74, style: 'N', isForeign: true, traits: ['fb'] },
    { id: 'int-ire-13', name: 'Seamus Carty', age: 28, nationality: 'Ireland', role: 'BL', batting: 24, bowling: 72, style: 'D', isForeign: true, traits: ['mv'] },
    { id: 'int-ire-14', name: 'Tadhg Neary', age: 24, nationality: 'Ireland', role: 'BL', batting: 27, bowling: 70, style: 'N', isForeign: true, traits: ['fb'] },
    { id: 'int-ire-15', name: 'Cian Garvey', age: 23, nationality: 'Ireland', role: 'BL', batting: 23, bowling: 69, style: 'N', isForeign: true, traits: ['m'] },

    // 🇿🇼 ZIMBABWE (15)
    { id: 'int-zim-1', name: 'Admire Tsvanga', age: 26, nationality: 'Zimbabwe', role: 'BT', batting: 70, bowling: 16, style: 'A', isForeign: true, pos: 'OP' },
    { id: 'int-zim-2', name: 'Brighton Mlambo', age: 28, nationality: 'Zimbabwe', role: 'BT', batting: 68, bowling: 14, style: 'N', isForeign: true },
    { id: 'int-zim-3', name: 'Clemence Dzvova', age: 25, nationality: 'Zimbabwe', role: 'BT', batting: 66, bowling: 12, style: 'N', isForeign: true },
    { id: 'int-zim-4', name: 'Denford Gwizi', age: 26, nationality: 'Zimbabwe', role: 'BT', batting: 64, bowling: 10, style: 'D', isForeign: true },
    { id: 'int-zim-5', name: 'Emmanuel Takura', age: 27, nationality: 'Zimbabwe', role: 'WK', batting: 64, bowling: 72, style: 'N', isForeign: true },
    { id: 'int-zim-6', name: 'Fortune Mutema', age: 26, nationality: 'Zimbabwe', role: 'AR', batting: 62, bowling: 64, style: 'N', isForeign: true, traits: ['mv'] },
    { id: 'int-zim-7', name: 'Gift Zvidza', age: 25, nationality: 'Zimbabwe', role: 'AR', batting: 60, bowling: 62, style: 'A', isForeign: true, traits: ['fb'] },
    { id: 'int-zim-8', name: 'Hardlife Mazvita', age: 28, nationality: 'Zimbabwe', role: 'AR', batting: 57, bowling: 60, style: 'D', isForeign: true, traits: ['os'] },
    { id: 'int-zim-9', name: 'Innocent Garwe', age: 26, nationality: 'Zimbabwe', role: 'SB', batting: 39, bowling: 70, style: 'N', isForeign: true, traits: ['ls'] },
    { id: 'int-zim-10', name: 'Justice Tembo', age: 24, nationality: 'Zimbabwe', role: 'SB', batting: 36, bowling: 67, style: 'D', isForeign: true, traits: ['laos'] },
    { id: 'int-zim-11', name: 'Knowledge Murima', age: 26, nationality: 'Zimbabwe', role: 'BL', batting: 26, bowling: 76, style: 'A', isForeign: true, traits: ['fbs'] },
    { id: 'int-zim-12', name: 'Lovemore Chatiza', age: 25, nationality: 'Zimbabwe', role: 'BL', batting: 25, bowling: 74, style: 'N', isForeign: true, traits: ['fb'] },
    { id: 'int-zim-13', name: 'Munashe Gumbo', age: 28, nationality: 'Zimbabwe', role: 'BL', batting: 24, bowling: 72, style: 'D', isForeign: true, traits: ['mv'] },
    { id: 'int-zim-14', name: 'Nyasha Ruzive', age: 24, nationality: 'Zimbabwe', role: 'BL', batting: 27, bowling: 70, style: 'N', isForeign: true, traits: ['fb'] },
    { id: 'int-zim-15', name: 'Obert Sithole', age: 23, nationality: 'Zimbabwe', role: 'BL', batting: 23, bowling: 69, style: 'N', isForeign: true, traits: ['m'] },

    // ASSOCIATES (5 each = 40)
    // 🇳🇱 NETHERLANDS (5)
    { id: 'int-ned-1', name: 'Joost Brouwer', age: 26, nationality: 'Netherlands', role: 'BT', batting: 66, bowling: 16, style: 'N', isForeign: true, pos: 'OP' },
    { id: 'int-ned-2', name: 'Sander Hendriks', age: 25, nationality: 'Netherlands', role: 'BT', batting: 63, bowling: 18, style: 'N', isForeign: true },
    { id: 'int-ned-3', name: 'Ruud de Haan', age: 27, nationality: 'Netherlands', role: 'AR', batting: 58, bowling: 60, style: 'N', isForeign: true, traits: ['mv'] },
    { id: 'int-ned-4', name: 'Thijs Veldman', age: 25, nationality: 'Netherlands', role: 'SB', batting: 38, bowling: 68, style: 'D', isForeign: true, traits: ['os'] },
    { id: 'int-ned-5', name: 'Maarten Dekker', age: 26, nationality: 'Netherlands', role: 'BL', batting: 27, bowling: 72, style: 'N', isForeign: true, traits: ['fb'] },

    // 🏴 SCOTLAND (5)
    { id: 'int-sco-1', name: 'Hamish Gunn', age: 26, nationality: 'Scotland', role: 'BT', batting: 65, bowling: 18, style: 'N', isForeign: true },
    { id: 'int-sco-2', name: 'Fergus Lamont', age: 27, nationality: 'Scotland', role: 'AR', batting: 58, bowling: 60, style: 'N', isForeign: true, traits: ['mv'] },
    { id: 'int-sco-3', name: 'Rory Buchanan', age: 25, nationality: 'Scotland', role: 'SB', batting: 39, bowling: 68, style: 'D', isForeign: true, traits: ['ls'] },
    { id: 'int-sco-4', name: 'Calum Rennie', age: 26, nationality: 'Scotland', role: 'BL', batting: 27, bowling: 72, style: 'N', isForeign: true, traits: ['fb'] },
    { id: 'int-sco-5', name: 'Struan Mackie', age: 24, nationality: 'Scotland', role: 'BL', batting: 25, bowling: 70, style: 'D', isForeign: true, traits: ['m'] },

    // 🇺🇸 USA (5)
    { id: 'int-usa-1', name: 'Trevor Hanson', age: 26, nationality: 'USA', role: 'BT', batting: 65, bowling: 18, style: 'N', isForeign: true },
    { id: 'int-usa-2', name: 'Dylan Pierce', age: 27, nationality: 'USA', role: 'AR', batting: 58, bowling: 60, style: 'N', isForeign: true, traits: ['mv'] },
    { id: 'int-usa-3', name: 'Vikram Desai', age: 25, nationality: 'USA', role: 'SB', batting: 40, bowling: 69, style: 'N', isForeign: true, traits: ['laos'] },
    { id: 'int-usa-4', name: 'Cole Henderson', age: 26, nationality: 'USA', role: 'BL', batting: 27, bowling: 73, style: 'N', isForeign: true, traits: ['fb'] },
    { id: 'int-usa-5', name: 'Marcus Bell', age: 25, nationality: 'USA', role: 'BL', batting: 25, bowling: 70, style: 'D', isForeign: true, traits: ['m'] },

    // 🇳🇵 NEPAL (5)
    { id: 'int-nep-1', name: 'Binod Khatri', age: 25, nationality: 'Nepal', role: 'BT', batting: 64, bowling: 18, style: 'N', isForeign: true },
    { id: 'int-nep-2', name: 'Rabin Dahal', age: 26, nationality: 'Nepal', role: 'AR', batting: 57, bowling: 59, style: 'N', isForeign: true, traits: ['os'] },
    { id: 'int-nep-3', name: 'Santosh Oli', age: 24, nationality: 'Nepal', role: 'SB', batting: 40, bowling: 70, style: 'D', isForeign: true, traits: ['ls'] },
    { id: 'int-nep-4', name: 'Pawan Rawal', age: 26, nationality: 'Nepal', role: 'BL', batting: 27, bowling: 71, style: 'N', isForeign: true, traits: ['fb'] },
    { id: 'int-nep-5', name: 'Lokesh Tamang', age: 24, nationality: 'Nepal', role: 'BL', batting: 25, bowling: 69, style: 'D', isForeign: true, traits: ['m'] },

    // 🇳🇦 NAMIBIA (5)
    { id: 'int-nam-1', name: 'Gerhard Kruiper', age: 26, nationality: 'Namibia', role: 'BT', batting: 64, bowling: 18, style: 'N', isForeign: true },
    { id: 'int-nam-2', name: 'Anton Haufiku', age: 27, nationality: 'Namibia', role: 'AR', batting: 57, bowling: 59, style: 'N', isForeign: true, traits: ['mv'] },
    { id: 'int-nam-3', name: 'Pieter Mwandingi', age: 25, nationality: 'Namibia', role: 'SB', batting: 39, bowling: 68, style: 'D', isForeign: true, traits: ['laos'] },
    { id: 'int-nam-4', name: 'Jaco Nghidipo', age: 26, nationality: 'Namibia', role: 'BL', batting: 27, bowling: 72, style: 'N', isForeign: true, traits: ['fb'] },
    { id: 'int-nam-5', name: 'Willem Shapumba', age: 24, nationality: 'Namibia', role: 'BL', batting: 25, bowling: 70, style: 'D', isForeign: true, traits: ['m'] },

    // 🇴🇲 OMAN (5)
    { id: 'int-omn-1', name: 'Ahmed Al-Kindi', age: 26, nationality: 'Oman', role: 'BT', batting: 64, bowling: 18, style: 'N', isForeign: true },
    { id: 'int-omn-2', name: 'Salim Al-Farsi', age: 27, nationality: 'Oman', role: 'AR', batting: 57, bowling: 59, style: 'N', isForeign: true, traits: ['os'] },
    { id: 'int-omn-3', name: 'Hilal Al-Maamari', age: 25, nationality: 'Oman', role: 'SB', batting: 40, bowling: 70, style: 'D', isForeign: true, traits: ['ls'] },
    { id: 'int-omn-4', name: 'Mazin Al-Siyabi', age: 26, nationality: 'Oman', role: 'BL', batting: 27, bowling: 72, style: 'N', isForeign: true, traits: ['fb'] },
    { id: 'int-omn-5', name: 'Said Al-Shukaili', age: 24, nationality: 'Oman', role: 'BL', batting: 25, bowling: 70, style: 'D', isForeign: true, traits: ['m'] },

    // 🇨🇦 CANADA (5)
    { id: 'int-can-1', name: 'Dilpreet Sandhu', age: 26, nationality: 'Canada', role: 'BT', batting: 64, bowling: 18, style: 'N', isForeign: true },
    { id: 'int-can-2', name: 'Jordan Whitely', age: 27, nationality: 'Canada', role: 'AR', batting: 57, bowling: 59, style: 'N', isForeign: true, traits: ['mv'] },
    { id: 'int-can-3', name: 'Ravi Bhatia', age: 25, nationality: 'Canada', role: 'SB', batting: 40, bowling: 69, style: 'D', isForeign: true, traits: ['os'] },
    { id: 'int-can-4', name: 'Colin McAllister', age: 26, nationality: 'Canada', role: 'BL', batting: 27, bowling: 73, style: 'N', isForeign: true, traits: ['fb'] },
    { id: 'int-can-5', name: 'Tariq Hussain', age: 24, nationality: 'Canada', role: 'BL', batting: 25, bowling: 70, style: 'D', isForeign: true, traits: ['m'] },

    // 🇦🇪 UAE (5)
    { id: 'int-uae-1', name: 'Ibrahim Al-Nuaimi', age: 25, nationality: 'UAE', role: 'BT', batting: 64, bowling: 18, style: 'N', isForeign: true },
    { id: 'int-uae-2', name: 'Raza Chaudhry', age: 27, nationality: 'UAE', role: 'AR', batting: 57, bowling: 59, style: 'N', isForeign: true, traits: ['os'] },
    { id: 'int-uae-3', name: 'Faizan Qadri', age: 25, nationality: 'UAE', role: 'SB', batting: 40, bowling: 70, style: 'D', isForeign: true, traits: ['ls'] },
    { id: 'int-uae-4', name: 'Omar Hashmi', age: 26, nationality: 'UAE', role: 'BL', batting: 27, bowling: 73, style: 'N', isForeign: true, traits: ['fb'] },
    { id: 'int-uae-5', name: 'Danish Mirza', age: 24, nationality: 'UAE', role: 'BL', batting: 25, bowling: 70, style: 'D', isForeign: true, traits: ['m'] },
];
