package com.example.data

data class RawPlayerData(
    val id: String,
    val name: String,
    val age: Int,
    val nationality: String,
    val role: String,
    val batting: Int,
    val bowling: Int,
    val style: String,
    val isForeign: Boolean,
    val isEmerging: Boolean = false,
    val battingOrderRange: String? = null,
    val bowlingHand: String? = null,
    val bowlingStyleLabel: String? = null,
    val pos: String? = null,
    val weakness: String? = null,
    val traits: List<String> = emptyList()
)

object InternationalRoster {
    // Part 1: West Indies (15), Sri Lanka (15), South Africa (15), England (15), Australia (15), New Zealand (15) = 90 players
    val PART_1: List<RawPlayerData> = listOf(
        // WEST INDIES (15)
        RawPlayerData("int-wi-4", "O. Daniels", 27, "West Indies", "BT", 71, 14, "N", true, pos = "OP"),
        RawPlayerData("int-wi-5", "R. Harewood", 25, "West Indies", "BT", 69, 12, "A", true),
        RawPlayerData("int-wi-6", "T. Beckford", 26, "West Indies", "BT", 67, 10, "N", true),
        RawPlayerData("int-wi-7", "V. Rampersad", 28, "West Indies", "BT", 64, 16, "D", true),
        RawPlayerData("int-wi-8", "G. Dalrymple", 27, "West Indies", "WK", 66, 74, "N", true),
        RawPlayerData("int-wi-9", "H. Pinnock", 26, "West Indies", "AR", 62, 64, "N", true, traits = listOf("mv")),
        RawPlayerData("int-wi-10", "B. Seaforth", 29, "West Indies", "AR", 58, 66, "D", true, traits = listOf("os")),
        RawPlayerData("int-wi-11", "C. Wilkinson", 24, "West Indies", "AR", 66, 60, "N", true, traits = listOf("m")),
        RawPlayerData("int-wi-12", "AA. Ramdeen", 28, "West Indies", "SB", 38, 70, "N", true, traits = listOf("os")),
        RawPlayerData("int-wi-13", "J. Sookdeo", 25, "West Indies", "SB", 36, 68, "D", true, traits = listOf("laos")),
        RawPlayerData("int-wi-14", "D. Blackman", 26, "West Indies", "BL", 26, 76, "A", true, traits = listOf("fb")),
        RawPlayerData("int-wi-15", "M. Greaves", 24, "West Indies", "BL", 24, 73, "N", true, traits = listOf("mv")),
        RawPlayerData("int-wi-16", "K. Straker", 27, "West Indies", "BL", 22, 79, "N", true, traits = listOf("fbs")),
        RawPlayerData("int-wi-17", "T. Haynesworth", 29, "West Indies", "BL", 25, 71, "D", true, traits = listOf("fb")),
        RawPlayerData("int-wi-18", "G. Alleyne", 23, "West Indies", "BL", 27, 70, "N", true, traits = listOf("m")),

        // SRI LANKA (15)
        RawPlayerData("int-sl-3", "D. Ranasinghe", 26, "Sri Lanka", "BT", 71, 14, "A", true, pos = "OP"),
        RawPlayerData("int-sl-4", "U. Weerakoon", 28, "Sri Lanka", "BT", 69, 12, "N", true),
        RawPlayerData("int-sl-5", "B. Ekanayake", 25, "Sri Lanka", "BT", 67, 10, "D", true),
        RawPlayerData("int-sl-6", "G. Liyanage", 27, "Sri Lanka", "BT", 65, 16, "N", true),
        RawPlayerData("int-sl-7", "H. Wijesekara", 26, "Sri Lanka", "WK", 64, 74, "N", true),
        RawPlayerData("int-sl-8", "V. Amarasena", 29, "Sri Lanka", "AR", 62, 64, "N", true, traits = listOf("os")),
        RawPlayerData("int-sl-9", "E. Gamage", 24, "Sri Lanka", "AR", 60, 62, "A", true, traits = listOf("ls")),
        RawPlayerData("int-sl-10", "O. Ratnayake", 28, "Sri Lanka", "AR", 57, 65, "D", true, traits = listOf("mv")),
        RawPlayerData("int-sl-11", "Y. Welagedara", 27, "Sri Lanka", "SB", 38, 71, "N", true, traits = listOf("os")),
        RawPlayerData("int-sl-12", "F. Ilangakoon", 25, "Sri Lanka", "SB", 36, 69, "D", true, traits = listOf("laos")),
        RawPlayerData("int-sl-13", "P. Dissanayake", 26, "Sri Lanka", "BL", 26, 77, "A", true, traits = listOf("fbs")),
        RawPlayerData("int-sl-14", "Z. Hettiarachchi", 24, "Sri Lanka", "BL", 24, 74, "N", true, traits = listOf("fb")),
        RawPlayerData("int-sl-15", "W. Jayakody", 29, "Sri Lanka", "BL", 23, 72, "D", true, traits = listOf("mv")),
        RawPlayerData("int-sl-16", "A. Kodikara", 25, "Sri Lanka", "BL", 27, 70, "N", true, traits = listOf("fb")),
        RawPlayerData("int-sl-17", "N. Weerasinghe", 23, "Sri Lanka", "BL", 25, 69, "N", true, traits = listOf("m")),

        // SOUTH AFRICA (15)
        RawPlayerData("int-sa-3", "C. Vermeulen", 27, "South Africa", "BT", 73, 16, "A", true, pos = "OP"),
        RawPlayerData("int-sa-4", "D. Smuts", 29, "South Africa", "BT", 70, 12, "N", true),
        RawPlayerData("int-sa-5", "M. Jooste", 25, "South Africa", "BT", 68, 14, "N", true),
        RawPlayerData("int-sa-6", "B. Landman", 26, "South Africa", "BT", 66, 10, "D", true),
        RawPlayerData("int-sa-7", "R. Grobler", 28, "South Africa", "WK", 67, 75, "N", true),
        RawPlayerData("int-sa-8", "F. Delport", 27, "South Africa", "AR", 64, 62, "N", true, traits = listOf("mv")),
        RawPlayerData("int-sa-9", "G. Lombard", 24, "South Africa", "AR", 60, 65, "A", true, traits = listOf("fb")),
        RawPlayerData("int-sa-10", "H. Roux", 28, "South Africa", "AR", 57, 63, "D", true, traits = listOf("os")),
        RawPlayerData("int-sa-11", "N. Moodley", 26, "South Africa", "SB", 39, 71, "N", true, traits = listOf("laos")),
        RawPlayerData("int-sa-12", "V. Padayachee", 25, "South Africa", "SB", 37, 68, "D", true, traits = listOf("lac")),
        RawPlayerData("int-sa-13", "A. Engelbrecht", 26, "South Africa", "BL", 25, 81, "A", true, traits = listOf("fbs")),
        RawPlayerData("int-sa-14", "B. Kotze", 24, "South Africa", "BL", 24, 77, "N", true, traits = listOf("fb")),
        RawPlayerData("int-sa-15", "C. Truter", 28, "South Africa", "BL", 26, 75, "D", true, traits = listOf("mv")),
        RawPlayerData("int-sa-16", "D. Visser", 25, "South Africa", "BL", 23, 73, "N", true, traits = listOf("fb")),
        RawPlayerData("int-sa-17", "E. Wessels", 23, "South Africa", "BL", 27, 71, "N", true, traits = listOf("m")),

        // ENGLAND (15)
        RawPlayerData("int-en-3", "G. Hartley", 26, "England", "BT", 72, 16, "A", true, pos = "OP"),
        RawPlayerData("int-en-4", "I. Whitfield", 28, "England", "BT", 70, 12, "N", true),
        RawPlayerData("int-en-5", "K. Gresham", 25, "England", "BT", 68, 15, "N", true),
        RawPlayerData("int-en-6", "M. Ellerby", 27, "England", "BT", 66, 10, "D", true),
        RawPlayerData("int-en-7", "P. Thornley", 28, "England", "WK", 66, 75, "N", true),
        RawPlayerData("int-en-8", "R. Pickering", 26, "England", "AR", 64, 63, "N", true, traits = listOf("mv")),
        RawPlayerData("int-en-9", "S. Hallam", 24, "England", "AR", 60, 66, "A", true, traits = listOf("fb")),
        RawPlayerData("int-en-10", "T. Brindle", 29, "England", "AR", 58, 64, "D", true, traits = listOf("os")),
        RawPlayerData("int-en-11", "U. Fothergill", 27, "England", "SB", 39, 72, "N", true, traits = listOf("ls")),
        RawPlayerData("int-en-12", "V. Cragg", 25, "England", "SB", 36, 69, "D", true, traits = listOf("laos")),
        RawPlayerData("int-en-13", "W. Hollis", 26, "England", "BL", 26, 83, "A", true, traits = listOf("fbs")),
        RawPlayerData("int-en-14", "L. Atherley", 25, "England", "BL", 25, 79, "N", true, traits = listOf("fb")),
        RawPlayerData("int-en-15", "Y. Marlow", 28, "England", "BL", 28, 76, "D", true, traits = listOf("mv")),
        RawPlayerData("int-en-16", "Z. Tennant", 24, "England", "BL", 24, 74, "N", true, traits = listOf("fb")),
        RawPlayerData("int-en-17", "E. Kingsford", 23, "England", "BL", 29, 72, "N", true, traits = listOf("m")),

        // AUSTRALIA (15)
        RawPlayerData("int-au-11", "C. Harcourt", 26, "Australia", "BT", 73, 14, "A", true, pos = "OP"),
        RawPlayerData("int-au-12", "D. Tolland", 28, "Australia", "BT", 70, 12, "N", true),
        RawPlayerData("int-au-13", "E. Grayson", 25, "Australia", "BT", 68, 16, "N", true),
        RawPlayerData("int-au-14", "F. Ballard", 27, "Australia", "BT", 66, 10, "D", true),
        RawPlayerData("int-au-15", "G. Pritchard", 28, "Australia", "WK", 66, 74, "N", true),
        RawPlayerData("int-au-16", "H. Kellerman", 26, "Australia", "AR", 63, 62, "N", true, traits = listOf("mv")),
        RawPlayerData("int-au-17", "I. Dunstan", 24, "Australia", "AR", 60, 66, "A", true, traits = listOf("fb")),
        RawPlayerData("int-au-18", "J. Mackay", 29, "Australia", "AR", 57, 63, "D", true, traits = listOf("os")),
        RawPlayerData("int-au-19", "K. Zeller", 27, "Australia", "SB", 40, 71, "N", true, traits = listOf("ls")),
        RawPlayerData("int-au-20", "L. Brennan", 25, "Australia", "SB", 37, 68, "D", true, traits = listOf("os")),
        RawPlayerData("int-au-21", "M. Strachan", 26, "Australia", "BL", 25, 82, "A", true, traits = listOf("fbs")),
        RawPlayerData("int-au-22", "N. Hartigan", 24, "Australia", "BL", 24, 78, "N", true, traits = listOf("fb")),
        RawPlayerData("int-au-23", "O. Gallagher", 28, "Australia", "BL", 27, 75, "D", true, traits = listOf("mv")),
        RawPlayerData("int-au-24", "P. Tregear", 25, "Australia", "BL", 26, 73, "N", true, traits = listOf("fb")),
        RawPlayerData("int-au-25", "Q. Hannaford", 23, "Australia", "BL", 28, 71, "N", true, traits = listOf("m")),

        // NEW ZEALAND (15)
        RawPlayerData("int-nz-6", "A. Carrick", 27, "New Zealand", "BT", 72, 14, "A", true, pos = "OP"),
        RawPlayerData("int-nz-7", "B. Tomoana", 28, "New Zealand", "BT", 69, 12, "N", true),
        RawPlayerData("int-nz-8", "C. Hemi", 25, "New Zealand", "BT", 67, 16, "N", true),
        RawPlayerData("int-nz-9", "D. Wiremu", 26, "New Zealand", "BT", 65, 10, "D", true),
        RawPlayerData("int-nz-10", "E. Pomare", 27, "New Zealand", "WK", 65, 73, "N", true),
        RawPlayerData("int-nz-11", "F. Kereama", 26, "New Zealand", "AR", 62, 63, "N", true, traits = listOf("mv")),
        RawPlayerData("int-nz-12", "G. Hapimana", 25, "New Zealand", "AR", 59, 65, "D", true, traits = listOf("os")),
        RawPlayerData("int-nz-13", "H. Ngata", 28, "New Zealand", "AR", 60, 60, "A", true, traits = listOf("m")),
        RawPlayerData("int-nz-14", "I. Reweti", 26, "New Zealand", "SB", 38, 70, "N", true, traits = listOf("laos")),
        RawPlayerData("int-nz-15", "J. Aperahama", 24, "New Zealand", "SB", 36, 67, "D", true, traits = listOf("ls")),
        RawPlayerData("int-nz-16", "K. Tuhoe", 26, "New Zealand", "BL", 25, 80, "A", true, traits = listOf("fbs")),
        RawPlayerData("int-nz-17", "L. Mahuta", 25, "New Zealand", "BL", 26, 76, "N", true, traits = listOf("fb")),
        RawPlayerData("int-nz-18", "M. Parata", 28, "New Zealand", "BL", 24, 73, "D", true, traits = listOf("mv")),
        RawPlayerData("int-nz-19", "N. Kingi", 24, "New Zealand", "BL", 27, 71, "N", true, traits = listOf("fb")),
        RawPlayerData("int-nz-20", "O. Tamati", 23, "New Zealand", "BL", 28, 69, "N", true, traits = listOf("m"))
    )

    // Part 2: Bangladesh (15), Ireland (15), Zimbabwe (15), 8 Associates (5 each = 40) = 85 players
    val PART_2: List<RawPlayerData> = listOf(
        // BANGLADESH (15)
        RawPlayerData("int-ban-1", "Arif Sarder", 26, "Bangladesh", "BT", 70, 16, "A", true, pos = "OP"),
        RawPlayerData("int-ban-2", "Belal Khondokar", 27, "Bangladesh", "BT", 68, 14, "N", true),
        RawPlayerData("int-ban-3", "Dipu Talukder", 25, "Bangladesh", "BT", 66, 12, "N", true),
        RawPlayerData("int-ban-4", "Emon Biswas", 26, "Bangladesh", "BT", 64, 10, "D", true),
        RawPlayerData("int-ban-5", "Faisal Munshi", 27, "Bangladesh", "WK", 64, 72, "N", true),
        RawPlayerData("int-ban-6", "Golam Sheikh", 26, "Bangladesh", "AR", 62, 64, "N", true, traits = listOf("os")),
        RawPlayerData("int-ban-7", "Habib Ahmed", 25, "Bangladesh", "AR", 60, 62, "A", true, traits = listOf("laos")),
        RawPlayerData("int-ban-8", "Iqbal Majumder", 28, "Bangladesh", "AR", 57, 60, "D", true, traits = listOf("mv")),
        RawPlayerData("int-ban-9", "Jahid Pramanik", 26, "Bangladesh", "SB", 40, 71, "N", true, traits = listOf("laos")),
        RawPlayerData("int-ban-10", "Kamrul Bhuiyan", 24, "Bangladesh", "SB", 37, 68, "D", true, traits = listOf("os")),
        RawPlayerData("int-ban-11", "Lutfor Mondol", 26, "Bangladesh", "BL", 26, 77, "A", true, traits = listOf("fbs")),
        RawPlayerData("int-ban-12", "Masud Parvez", 25, "Bangladesh", "BL", 25, 75, "N", true, traits = listOf("fb")),
        RawPlayerData("int-ban-13", "Nasir Gazi", 28, "Bangladesh", "BL", 24, 73, "D", true, traits = listOf("mv")),
        RawPlayerData("int-ban-14", "Omar Faruque", 24, "Bangladesh", "BL", 27, 71, "N", true, traits = listOf("fb")),
        RawPlayerData("int-ban-15", "Parvez Sikder", 23, "Bangladesh", "BL", 23, 70, "N", true, traits = listOf("m")),

        // IRELAND (15)
        RawPlayerData("int-ire-1", "Gavin Delaney", 26, "Ireland", "BT", 70, 16, "A", true, pos = "OP"),
        RawPlayerData("int-ire-2", "Hugh Brennan", 28, "Ireland", "BT", 68, 14, "N", true),
        RawPlayerData("int-ire-3", "Ian Fitzgerald", 25, "Ireland", "BT", 66, 12, "N", true),
        RawPlayerData("int-ire-4", "Jack Moran", 26, "Ireland", "BT", 64, 10, "D", true),
        RawPlayerData("int-ire-5", "Kieran Lynch", 27, "Ireland", "WK", 64, 72, "N", true),
        RawPlayerData("int-ire-6", "Liam Costello", 26, "Ireland", "AR", 62, 64, "N", true, traits = listOf("mv")),
        RawPlayerData("int-ire-7", "Martin Cahill", 25, "Ireland", "AR", 60, 62, "A", true, traits = listOf("fb")),
        RawPlayerData("int-ire-8", "Niall Gorman", 28, "Ireland", "AR", 57, 60, "D", true, traits = listOf("os")),
        RawPlayerData("int-ire-9", "Oisin Tierney", 26, "Ireland", "SB", 39, 70, "N", true, traits = listOf("ls")),
        RawPlayerData("int-ire-10", "Padraig Dunne", 24, "Ireland", "SB", 36, 67, "D", true, traits = listOf("laos")),
        RawPlayerData("int-ire-11", "Quinn Rafferty", 26, "Ireland", "BL", 26, 76, "A", true, traits = listOf("fbs")),
        RawPlayerData("int-ire-12", "Rory Sheehan", 25, "Ireland", "BL", 25, 74, "N", true, traits = listOf("fb")),
        RawPlayerData("int-ire-13", "Seamus Carty", 28, "Ireland", "BL", 24, 72, "D", true, traits = listOf("mv")),
        RawPlayerData("int-ire-14", "Tadhg Neary", 24, "Ireland", "BL", 27, 70, "N", true, traits = listOf("fb")),
        RawPlayerData("int-ire-15", "Cian Garvey", 23, "Ireland", "BL", 23, 69, "N", true, traits = listOf("m")),

        // ZIMBABWE (15)
        RawPlayerData("int-zim-1", "Admire Tsvanga", 26, "Zimbabwe", "BT", 70, 16, "A", true, pos = "OP"),
        RawPlayerData("int-zim-2", "Brighton Mlambo", 28, "Zimbabwe", "BT", 68, 14, "N", true),
        RawPlayerData("int-zim-3", "Clemence Dzvova", 25, "Zimbabwe", "BT", 66, 12, "N", true),
        RawPlayerData("int-zim-4", "Denford Gwizi", 26, "Zimbabwe", "BT", 64, 10, "D", true),
        RawPlayerData("int-zim-5", "Emmanuel Takura", 27, "Zimbabwe", "WK", 64, 72, "N", true),
        RawPlayerData("int-zim-6", "Fortune Mutema", 26, "Zimbabwe", "AR", 62, 64, "N", true, traits = listOf("mv")),
        RawPlayerData("int-zim-7", "Gift Zvidza", 25, "Zimbabwe", "AR", 60, 62, "A", true, traits = listOf("fb")),
        RawPlayerData("int-zim-8", "Hardlife Mazvita", 28, "Zimbabwe", "AR", 57, 60, "D", true, traits = listOf("os")),
        RawPlayerData("int-zim-9", "Innocent Garwe", 26, "Zimbabwe", "SB", 39, 70, "N", true, traits = listOf("ls")),
        RawPlayerData("int-zim-10", "Justice Tembo", 24, "Zimbabwe", "SB", 36, 67, "D", true, traits = listOf("laos")),
        RawPlayerData("int-zim-11", "Knowledge Murima", 26, "Zimbabwe", "BL", 26, 76, "A", true, traits = listOf("fbs")),
        RawPlayerData("int-zim-12", "Lovemore Chatiza", 25, "Zimbabwe", "BL", 25, 74, "N", true, traits = listOf("fb")),
        RawPlayerData("int-zim-13", "Munashe Gumbo", 28, "Zimbabwe", "BL", 24, 72, "D", true, traits = listOf("mv")),
        RawPlayerData("int-zim-14", "Nyasha Ruzive", 24, "Zimbabwe", "BL", 27, 70, "N", true, traits = listOf("fb")),
        RawPlayerData("int-zim-15", "Obert Sithole", 23, "Zimbabwe", "BL", 23, 69, "N", true, traits = listOf("m")),

        // NETHERLANDS (5)
        RawPlayerData("int-ned-1", "Joost Brouwer", 26, "Netherlands", "BT", 66, 16, "N", true, pos = "OP"),
        RawPlayerData("int-ned-2", "Sander Hendriks", 25, "Netherlands", "BT", 63, 18, "N", true),
        RawPlayerData("int-ned-3", "Ruud de Haan", 27, "Netherlands", "AR", 58, 60, "N", true, traits = listOf("mv")),
        RawPlayerData("int-ned-4", "Thijs Veldman", 25, "Netherlands", "SB", 38, 68, "D", true, traits = listOf("os")),
        RawPlayerData("int-ned-5", "Maarten Dekker", 26, "Netherlands", "BL", 27, 72, "N", true, traits = listOf("fb")),

        // SCOTLAND (5)
        RawPlayerData("int-sco-1", "Hamish Gunn", 26, "Scotland", "BT", 65, 18, "N", true),
        RawPlayerData("int-sco-2", "Fergus Lamont", 27, "Scotland", "AR", 58, 60, "N", true, traits = listOf("mv")),
        RawPlayerData("int-sco-3", "Rory Buchanan", 25, "Scotland", "SB", 39, 68, "D", true, traits = listOf("ls")),
        RawPlayerData("int-sco-4", "Calum Rennie", 26, "Scotland", "BL", 27, 72, "N", true, traits = listOf("fb")),
        RawPlayerData("int-sco-5", "Struan Mackie", 24, "Scotland", "BL", 25, 70, "D", true, traits = listOf("m")),

        // USA (5)
        RawPlayerData("int-usa-1", "Trevor Hanson", 26, "USA", "BT", 65, 18, "N", true),
        RawPlayerData("int-usa-2", "Dylan Pierce", 27, "USA", "AR", 58, 60, "N", true, traits = listOf("mv")),
        RawPlayerData("int-usa-3", "Vikram Desai", 25, "USA", "SB", 40, 69, "N", true, traits = listOf("laos")),
        RawPlayerData("int-usa-4", "Cole Henderson", 26, "USA", "BL", 27, 73, "N", true, traits = listOf("fb")),
        RawPlayerData("int-usa-5", "Marcus Bell", 25, "USA", "BL", 25, 70, "D", true, traits = listOf("m")),

        // NEPAL (5)
        RawPlayerData("int-nep-1", "Binod Khatri", 25, "Nepal", "BT", 64, 18, "N", true),
        RawPlayerData("int-nep-2", "Rabin Dahal", 26, "Nepal", "AR", 57, 59, "N", true, traits = listOf("os")),
        RawPlayerData("int-nep-3", "Santosh Oli", 24, "Nepal", "SB", 40, 70, "D", true, traits = listOf("ls")),
        RawPlayerData("int-nep-4", "Pawan Rawal", 26, "Nepal", "BL", 27, 71, "N", true, traits = listOf("fb")),
        RawPlayerData("int-nep-5", "Lokesh Tamang", 24, "Nepal", "BL", 25, 69, "D", true, traits = listOf("m")),

        // NAMIBIA (5)
        RawPlayerData("int-nam-1", "Gerhard Kruiper", 26, "Namibia", "BT", 64, 18, "N", true),
        RawPlayerData("int-nam-2", "Anton Haufiku", 27, "Namibia", "AR", 57, 59, "N", true, traits = listOf("mv")),
        RawPlayerData("int-nam-3", "Pieter Mwandingi", 25, "Namibia", "SB", 39, 68, "D", true, traits = listOf("laos")),
        RawPlayerData("int-nam-4", "Jaco Nghidipo", 26, "Namibia", "BL", 27, 72, "N", true, traits = listOf("fb")),
        RawPlayerData("int-nam-5", "Willem Shapumba", 24, "Namibia", "BL", 25, 70, "D", true, traits = listOf("m")),

        // OMAN (5)
        RawPlayerData("int-omn-1", "Ahmed Al-Kindi", 26, "Oman", "BT", 64, 18, "N", true),
        RawPlayerData("int-omn-2", "Salim Al-Farsi", 27, "Oman", "AR", 57, 59, "N", true, traits = listOf("os")),
        RawPlayerData("int-omn-3", "Hilal Al-Maamari", 25, "Oman", "SB", 40, 70, "D", true, traits = listOf("ls")),
        RawPlayerData("int-omn-4", "Mazin Al-Siyabi", 26, "Oman", "BL", 27, 72, "N", true, traits = listOf("fb")),
        RawPlayerData("int-omn-5", "Said Al-Shukaili", 24, "Oman", "BL", 25, 70, "D", true, traits = listOf("m")),

        // CANADA (5)
        RawPlayerData("int-can-1", "Dilpreet Sandhu", 26, "Canada", "BT", 64, 18, "N", true),
        RawPlayerData("int-can-2", "Jordan Whitely", 27, "Canada", "AR", 57, 59, "N", true, traits = listOf("mv")),
        RawPlayerData("int-can-3", "Ravi Bhatia", 25, "Canada", "SB", 40, 69, "D", true, traits = listOf("os")),
        RawPlayerData("int-can-4", "Colin McAllister", 26, "Canada", "BL", 27, 73, "N", true, traits = listOf("fb")),
        RawPlayerData("int-can-5", "Tariq Hussain", 24, "Canada", "BL", 25, 70, "D", true, traits = listOf("m")),

        // UAE (5)
        RawPlayerData("int-uae-1", "Ibrahim Al-Nuaimi", 25, "UAE", "BT", 64, 18, "N", true),
        RawPlayerData("int-uae-2", "Raza Chaudhry", 27, "UAE", "AR", 57, 59, "N", true, traits = listOf("os")),
        RawPlayerData("int-uae-3", "Faizan Qadri", 25, "UAE", "SB", 40, 70, "D", true, traits = listOf("ls")),
        RawPlayerData("int-uae-4", "Omar Hashmi", 26, "UAE", "BL", 27, 73, "N", true, traits = listOf("fb")),
        RawPlayerData("int-uae-5", "Danish Mirza", 24, "UAE", "BL", 25, 70, "D", true, traits = listOf("m"))
    )
}
