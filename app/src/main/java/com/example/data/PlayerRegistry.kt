package com.example.data

import com.example.engine.CoreUtils
import com.example.model.BattingStyle
import com.example.model.BowlingSubType
import com.example.model.Format
import com.example.model.Player
import com.example.model.PlayerRole
import com.example.model.PlayerStats
import kotlin.random.Random

object PlayerRegistry {
    private val bowlingTypeMap: Map<String, BowlingSubType> = mapOf(
        "ls" to BowlingSubType.LS,
        "os" to BowlingSubType.OS,
        "lals" to BowlingSubType.LALS,
        "laos" to BowlingSubType.LAOS,
        "lac" to BowlingSubType.LAC,
        "mv" to BowlingSubType.MV,
        "fb" to BowlingSubType.FB,
        "fbs" to BowlingSubType.FBS,
        "m" to BowlingSubType.M
    )

    private val roleMap: Map<String, PlayerRole> = mapOf(
        "AR" to PlayerRole.ALL_ROUNDER,
        "WK" to PlayerRole.WICKET_KEEPER,
        "BL" to PlayerRole.FAST_BOWLER,
        "SB" to PlayerRole.SPIN_BOWLER,
        "BT" to PlayerRole.BATSMAN
    )

    private val styleMap: Map<String, BattingStyle> = mapOf(
        "A" to BattingStyle.AGGRESSIVE,
        "D" to BattingStyle.DEFENSIVE,
        "N" to BattingStyle.NORMAL,
        "NA" to BattingStyle.NA
    )

    val RAW_DATA_INTERNATIONAL: List<RawPlayerData> = listOf(
        // Australia (10)
        RawPlayerData("int-au-1", "A. Haddin", 35, "Australia", "AR", 65, 56, "A", true, battingOrderRange = "6to8", pos = "Finisher", weakness = "ls & fbs"),
        RawPlayerData("int-au-2", "Langer", 32, "Australia", "BL", 22, 72, "D", true, battingOrderRange = "8to11", traits = listOf("fbs")),
        RawPlayerData("int-au-3", "Parsh", 26, "Australia", "WK", 76, 0, "N", true, battingOrderRange = "1to3", pos = "OP"),
        RawPlayerData("int-au-4", "Mausechate", 28, "Australia", "BT", 69, 23, "A", true, battingOrderRange = "3to7", pos = "Finisher"),
        RawPlayerData("int-au-5", "Wade", 34, "Australia", "BL", 25, 84, "D", true, battingOrderRange = "8to11", traits = listOf("fbs")),
        RawPlayerData("int-au-6", "Lance", 24, "Australia", "BT", 76, 0, "N", true, battingOrderRange = "1to3", pos = "OP"),
        RawPlayerData("int-au-7", "M.G. Glaxen", 31, "Australia", "AR", 82, 65, "A", true, battingOrderRange = "1to7", pos = "OP", traits = listOf("ls", "Power Hitter")),
        RawPlayerData("int-au-8", "J. Harris", 29, "Australia", "AR", 56, 45, "N", true, battingOrderRange = "5to9", pos = "Finisher", traits = listOf("m")),
        RawPlayerData("int-au-9", "Lin", 23, "Australia", "BL", 34, 68, "N", true, battingOrderRange = "8to11", traits = listOf("fb")),
        RawPlayerData("int-au-10", "Wilton", 30, "Australia", "AR", 72, 64, "N", true, battingOrderRange = "3to5", traits = listOf("mv")),
        // New Zealand (5)
        RawPlayerData("int-nz-1", "Waller", 27, "New Zealand", "BL", 23, 67, "N", true, battingOrderRange = "8to11", traits = listOf("mv")),
        RawPlayerData("int-nz-2", "B. Rington", 25, "New Zealand", "AR", 45, 56, "N", true, battingOrderRange = "6to11", pos = "Finisher", traits = listOf("fb")),
        RawPlayerData("int-nz-3", "Addams", 29, "New Zealand", "AR", 55, 45, "N", true, battingOrderRange = "5to11", pos = "Finisher", traits = listOf("fb")),
        RawPlayerData("int-nz-4", "S. Warner", 37, "New Zealand", "BT", 76, 33, "A", true, battingOrderRange = "1to3", pos = "OP"),
        RawPlayerData("int-nz-5", "Sprike", 31, "New Zealand", "WK", 80, 0, "A", true, battingOrderRange = "1to3", pos = "OP"),
        // West Indies (3)
        RawPlayerData("int-wi-1", "Jordan", 24, "West Indies", "BL", 23, 66, "N", true, battingOrderRange = "8to11", traits = listOf("fb")),
        RawPlayerData("int-wi-2", "N. Fill", 22, "West Indies", "SB", 22, 68, "N", true, battingOrderRange = "8to11", traits = listOf("lac")),
        RawPlayerData("int-wi-3", "A. Chadwick", 32, "West Indies", "WK", 73, 0, "A", true, battingOrderRange = "1to4", pos = "OP"),
        // Sri Lanka (2)
        RawPlayerData("int-sl-1", "Sriwardna", 35, "Sri Lanka", "BT", 67, 0, "D", true, battingOrderRange = "4to6"),
        RawPlayerData("int-sl-2", "C. Dhanushka", 37, "Sri Lanka", "AR", 45, 66, "D", true, battingOrderRange = "7to9", traits = listOf("ls")),
        // South Africa (2)
        RawPlayerData("int-sa-1", "James", 34, "South Africa", "AR", 63, 66, "A", true, battingOrderRange = "5to8", traits = listOf("lals")),
        RawPlayerData("int-sa-2", "Aram", 31, "South Africa", "AR", 45, 66, "D", true, battingOrderRange = "6,8", traits = listOf("os")),
        // England (2)
        RawPlayerData("int-en-1", "N. Colin", 29, "England", "AR", 70, 61, "N", true, battingOrderRange = "6,8", traits = listOf("laos")),
        RawPlayerData("int-en-2", "D. Quentin", 28, "England", "BT", 56, 23, "N", true, battingOrderRange = "5,8")
    )

    val RAW_DATA_SPINNERS: List<RawPlayerData> = listOf(
        RawPlayerData("sb-1", "Rahat", 24, "Local", "SB", 12, 59, "N", false, traits = listOf("ls")),
        RawPlayerData("sb-2", "Abrar", 26, "Local", "SB", 22, 62, "D", false, traits = listOf("os")),
        RawPlayerData("sb-3", "Anwar", 26, "Local", "SB", 28, 81, "N", false, traits = listOf("ls")),
        RawPlayerData("sb-4", "Arshad", 28, "Local", "SB", 22, 56, "D", false, traits = listOf("ls")),
        RawPlayerData("sb-5", "Mehrab", 22, "Local", "SB", 16, 62, "D", false, traits = listOf("lals")),
        RawPlayerData("sb-6", "Bilal", 21, "Local", "SB", 40, 78, "N", false),
        RawPlayerData("sb-7", "Adnan", 28, "Local", "SB", 12, 56, "D", false, traits = listOf("laos")),
        RawPlayerData("sb-8", "Riaz", 22, "Local", "SB", 11, 55, "N", false, traits = listOf("lac")),
        RawPlayerData("sb-9", "Amjad", 22, "Local", "SB", 30, 69, "D", false, traits = listOf("os")),
        RawPlayerData("sb-10", "Rehan", 22, "Local", "SB", 12, 61, "N", false, traits = listOf("ls")),
        RawPlayerData("sb-11", "N. Samad", 26, "Local", "SB", 23, 55, "D", false, traits = listOf("lac")),
        RawPlayerData("sb-12", "M. Amjad", 30, "Local", "SB", 45, 68, "N", false, traits = listOf("ls")),
        RawPlayerData("sb-13", "Asim", 22, "Local", "SB", 23, 71, "D", false, traits = listOf("os"))
    )

    val RAW_DATA_ALLROUNDERS: List<RawPlayerData> = listOf(
        RawPlayerData("ar-1", "Khalid", 25, "Local", "AR", 54, 45, "N", false, traits = listOf("lals")),
        RawPlayerData("ar-2", "Taimoor", 25, "Local", "AR", 56, 51, "N", false, traits = listOf("os")),
        RawPlayerData("ar-3", "Saeed", 27, "Local", "AR", 60, 58, "N", false, traits = listOf("os")),
        RawPlayerData("ar-4", "Najaf", 35, "Local", "AR", 41, 63, "D", false, traits = listOf("ls")),
        RawPlayerData("ar-5", "Jahangir", 36, "Local", "AR", 60, 58, "D", false, pos = "Finisher", traits = listOf("os")),
        RawPlayerData("ar-6", "M. Asghar", 24, "Local", "AR", 56, 55, "N", false, pos = "Finisher", traits = listOf("m")),
        RawPlayerData("ar-7", "Amir", 37, "Local", "AR", 81, 85, "NA", false, traits = listOf("ls")),
        RawPlayerData("ar-8", "Mansoor", 23, "Local", "AR", 55, 65, "N", false, traits = listOf("ls")),
        RawPlayerData("ar-9", "Aftab", 26, "Local", "AR", 70, 61, "NA", false, pos = "OP", traits = listOf("os")),
        RawPlayerData("ar-10", "Wahab", 35, "Local", "AR", 50, 51, "N", false, traits = listOf("os")),
        RawPlayerData("ar-11", "Aaqib Raza", 25, "Local", "AR", 78, 70, "A", false, traits = listOf("fb")),
        RawPlayerData("ar-12", "Sike", 25, "Local", "AR", 87, 85, "NA", false, pos = "OP", traits = listOf("fbs")),
        RawPlayerData("ar-13", "Nawaz", 23, "Local", "AR", 57, 67, "A", false, traits = listOf("mv")),
        RawPlayerData("ar-14", "Muhammad Tahir", 29, "Local", "AR", 60, 56, "A", false, traits = listOf("m")),
        RawPlayerData("ar-15", "Irfaan Ali", 28, "Local", "AR", 70, 56, "N", false, traits = listOf("os"))
    )

    val RAW_DATA_WK: List<RawPlayerData> = listOf(
        RawPlayerData("wk-1", "M. Imran", 24, "Local", "WK", 68, 60, "A", false),
        RawPlayerData("wk-2", "S. Khan", 24, "Local", "WK", 75, 87, "D", false, pos = "OP"),
        RawPlayerData("wk-3", "Ali", 24, "Local", "WK", 60, 67, "D", false),
        RawPlayerData("wk-4", "A. Sajjad", 34, "Local", "WK", 55, 69, "N", false),
        RawPlayerData("wk-5", "Zulqarnain", 24, "Local", "WK", 70, 78, "N", false, pos = "OP"),
        RawPlayerData("wk-6", "Haseebullah", 21, "Local", "WK", 72, 78, "NA", false, pos = "OP"),
        RawPlayerData("wk-7", "Shahid Latif", 31, "Local", "WK", 59, 67, "N", false),
        RawPlayerData("wk-8", "Yaqoob", 22, "Local", "WK", 63, 68, "D", false),
        RawPlayerData("wk-9", "I. Javed", 22, "Local", "WK", 84, 85, "NA", false, pos = "OP"),
        RawPlayerData("wk-10", "M. Amin", 24, "Local", "WK", 79, 80, "NA", false, pos = "OP"),
        RawPlayerData("wk-11", "Aslam Sattar", 24, "Local", "WK", 55, 60, "D", false),
        RawPlayerData("wk-12", "Atiq Ali", 26, "Local", "WK", 62, 72, "N", false, pos = "OP"),
        RawPlayerData("wk-13", "Zahid", 22, "Local", "WK", 77, 76, "N", false, pos = "OP"),
        RawPlayerData("wk-14", "Uddin Ali", 26, "Local", "WK", 55, 65, "N", false, pos = "OP"),
        RawPlayerData("wk-15", "R. Saad", 22, "Local", "WK", 60, 70, "N", false)
    )

    val RAW_DATA_FAST: List<RawPlayerData> = listOf(
        RawPlayerData("bl-1", "Ilyas", 24, "Local", "BL", 11, 63, "D", false, traits = listOf("fb")),
        RawPlayerData("bl-2", "Waheed", 29, "Local", "BL", 10, 55, "D", false, traits = listOf("mv")),
        RawPlayerData("bl-3", "M. Ali", 23, "Local", "BL", 23, 67, "D", false, traits = listOf("mv")),
        RawPlayerData("bl-4", "Sohail", 39, "Local", "BL", 24, 75, "D", false, traits = listOf("fbs")),
        RawPlayerData("bl-5", "Zia", 25, "Local", "BL", 23, 72, "N", false, traits = listOf("fb")),
        RawPlayerData("bl-6", "Azam", 25, "Local", "BL", 23, 70, "D", false, traits = listOf("fb")),
        RawPlayerData("bl-7", "Faraz Khan", 21, "Local", "BL", 12, 56, "N", false, traits = listOf("mv")),
        RawPlayerData("bl-8", "Waleed", 25, "Local", "BL", 23, 55, "D", false, traits = listOf("m")),
        RawPlayerData("bl-9", "Atif Maqbool", 27, "Local", "BL", 12, 53, "N", false, traits = listOf("m")),
        RawPlayerData("bl-10", "Rizwan", 29, "Local", "BL", 22, 70, "N", false, traits = listOf("fb")),
        RawPlayerData("bl-11", "Salman", 23, "Local", "BL", 30, 73, "D", false, traits = listOf("fb")),
        RawPlayerData("bl-12", "Naseem", 23, "Local", "BL", 22, 81, "D", false, traits = listOf("fb")),
        RawPlayerData("bl-13", "Aramzad", 23, "Local", "BL", 25, 85, "N", false, traits = listOf("fbs")),
        RawPlayerData("bl-14", "M. Arif", 30, "Local", "BL", 12, 55, "D", false, traits = listOf("m")),
        RawPlayerData("bl-15", "Waheed (2)", 24, "Local", "BL", 16, 59, "D", false, traits = listOf("m")),
        RawPlayerData("bl-16", "Naeem", 29, "Local", "BL", 22, 75, "N", false, traits = listOf("mv")),
        RawPlayerData("bl-17", "Akhlaq", 24, "Local", "BL", 22, 69, "N", false, traits = listOf("fb")),
        RawPlayerData("bl-18", "Ahsan", 26, "Local", "BL", 22, 78, "N", false, traits = listOf("fbs")),
        RawPlayerData("bl-19", "Farhan", 24, "Local", "BL", 24, 80, "N", false, traits = listOf("fbs")),
        RawPlayerData("bl-20", "N. Javed", 22, "Local", "BL", 22, 49, "D", false, traits = listOf("m")),
        RawPlayerData("bl-21", "Sohail Ahmed", 25, "Local", "BL", 23, 46, "D", false, traits = listOf("m")),
        RawPlayerData("bl-22", "Muzafar", 24, "Local", "BL", 22, 71, "N", false, traits = listOf("fb")),
        RawPlayerData("bl-23", "Sameen", 28, "Local", "BL", 22, 72, "N", false, traits = listOf("fb")),
        RawPlayerData("bl-24", "Zohaib", 21, "Local", "BL", 36, 85, "N", false, traits = listOf("fbs")),
        RawPlayerData("bl-25", "Iqrar", 22, "Local", "BL", 19, 90, "D", false, traits = listOf("fbs"))
    )

    val RAW_DATA_BT: List<RawPlayerData> = listOf(
        RawPlayerData("bt-1", "Jahid", 27, "Local", "BT", 61, 22, "A", false, pos = "Finisher"),
        RawPlayerData("bt-2", "Shahid", 28, "Local", "BT", 68, 45, "N", false, traits = listOf("os")),
        RawPlayerData("bt-3", "Altaf", 30, "Local", "BT", 55, 10, "N", false, pos = "OP"),
        RawPlayerData("bt-4", "Yasir", 25, "Local", "BT", 67, 12, "N", false),
        RawPlayerData("bt-5", "Nauman", 28, "Local", "BT", 72, 12, "N", false, pos = "OP"),
        RawPlayerData("bt-6", "Nasir", 26, "Local", "BT", 81, 48, "NA", false, pos = "OP"),
        RawPlayerData("bt-7", "Haider", 24, "Local", "BT", 62, 25, "N", false, pos = "Top 4"),
        RawPlayerData("bt-8", "Asad", 28, "Local", "BT", 60, 11, "N", false, pos = "OP"),
        RawPlayerData("bt-9", "Siraj", 30, "Local", "BT", 63, 22, "D", false, pos = "OP"),
        RawPlayerData("bt-10", "Aziz", 24, "Local", "BT", 53, 22, "A", false),
        RawPlayerData("bt-11", "Aslam", 28, "Local", "BT", 71, 12, "D", false),
        RawPlayerData("bt-12", "Abid", 32, "Local", "BT", 79, 45, "NA", false, pos = "Top 4"),
        RawPlayerData("bt-13", "Husnain", 28, "Local", "BT", 72, 22, "A", false, pos = "Finisher"),
        RawPlayerData("bt-14", "Qasim", 28, "Local", "BT", 45, 12, "N", false),
        RawPlayerData("bt-15", "K. Navid", 29, "Local", "BT", 72, 45, "N", false),
        RawPlayerData("bt-16", "Shoaib Khan", 31, "Local", "BT", 56, 25, "D", false, pos = "Finisher"),
        RawPlayerData("bt-17", "A. Usman", 23, "Local", "BT", 53, 22, "N", false, pos = "OP"),
        RawPlayerData("bt-18", "Aafaq", 22, "Local", "BT", 50, 10, "D", false),
        RawPlayerData("bt-19", "Fakhrudin", 26, "Local", "BT", 70, 23, "D", false),
        RawPlayerData("bt-20", "A. Hafeez", 29, "Local", "BT", 68, 11, "N", false, pos = "OP"),
        RawPlayerData("bt-21", "Hamid Hasan", 28, "Local", "BT", 70, 10, "A", false, pos = "Finisher"),
        RawPlayerData("bt-22", "S. Hasan", 30, "Local", "BT", 65, 10, "D", false),
        RawPlayerData("bt-23", "Zakir", 23, "Local", "BT", 59, 11, "D", false, pos = "Finisher"),
        RawPlayerData("bt-24", "Sadiq", 24, "Local", "BT", 46, 10, "D", false),
        RawPlayerData("bt-25", "A. Jamal", 29, "Local", "BT", 59, 0, "A", false, pos = "Finisher"),
        RawPlayerData("bt-26", "Ashfaq", 22, "Local", "BT", 55, 10, "D", false),
        RawPlayerData("bt-27", "Farhan", 26, "Local", "BT", 78, 10, "N", false, pos = "OP"),
        RawPlayerData("bt-28", "M. Musa", 21, "Local", "BT", 72, 8, "A", false, pos = "Finisher"),
        RawPlayerData("bt-29", "Abass", 27, "Local", "BT", 72, 0, "A", false, pos = "Finisher"),
        RawPlayerData("bt-30", "Faisal Hasan", 27, "Local", "BT", 83, 60, "NA", false, pos = "Finisher"),
        RawPlayerData("bt-31", "Muhammad Shahzain", 23, "Local", "BT", 70, 34, "N", false, pos = "Finisher"),
        RawPlayerData("bt-32", "Azhar", 34, "Local", "BT", 75, 45, "A", false)
    )

    // 55 Local Emerging Free Agents
    val RAW_DATA_EMERGING: List<RawPlayerData> = listOf(
        RawPlayerData("em-1", "Ahsan Qureshi", 20, "Local", "BT", 57, 41, "D", false, true, pos = "OP"),
        RawPlayerData("em-2", "Zeeshan Malik", 19, "Local", "BT", 51, 40, "N", false, true, pos = "OP"),
        RawPlayerData("em-3", "Imran Latif", 21, "Local", "BT", 44, 40, "A", false, true, pos = "OP"),
        RawPlayerData("em-4", "Adnan Sheikh", 20, "Local", "BT", 55, 43, "N", false, true, pos = "OP"),
        RawPlayerData("em-5", "Sajid Farooq", 22, "Local", "BT", 59, 42, "D", false, true, pos = "OP"),
        RawPlayerData("em-6", "Rashid Nawaz", 20, "Local", "BT", 49, 40, "N", false, true),
        RawPlayerData("em-7", "Kamran Siddiqui", 21, "Local", "BT", 51, 44, "D", false, true),
        RawPlayerData("em-8", "Noman Ali", 19, "Local", "BT", 42, 41, "A", false, true),
        RawPlayerData("em-9", "Shahid Hussain", 21, "Local", "BT", 54, 45, "N", false, true),
        RawPlayerData("em-10", "Aqib Jatoi", 20, "Local", "BT", 44, 40, "A", false, true),
        RawPlayerData("em-11", "Bilal Ahmed", 19, "Local", "BT", 40, 40, "D", false, true),
        RawPlayerData("em-12", "Tariq Hanif", 21, "Local", "BT", 52, 44, "N", false, true),
        RawPlayerData("em-13", "Fahad Rafiq", 22, "Local", "BT", 56, 41, "N", false, true),
        RawPlayerData("em-14", "Owais Bashir", 20, "Local", "BT", 50, 42, "A", false, true),
        RawPlayerData("em-15", "Mehmood Aslam", 21, "Local", "BT", 48, 44, "D", false, true),
        RawPlayerData("em-16", "Hamza Iqbal", 20, "Local", "WK", 58, 40, "A", false, true),
        RawPlayerData("em-17", "Usman Akhtar", 21, "Local", "WK", 54, 40, "N", false, true),
        RawPlayerData("em-18", "Ali Raza", 19, "Local", "WK", 44, 40, "D", false, true),
        RawPlayerData("em-19", "Yasir Shahid", 20, "Local", "WK", 51, 40, "A", false, true),
        RawPlayerData("em-20", "Kashif Nawaz", 21, "Local", "WK", 49, 40, "N", false, true),
        RawPlayerData("em-21", "Mubashir Khan", 21, "Local", "AR", 57, 53, "N", false, true, traits = listOf("m")),
        RawPlayerData("em-22", "Naveed Anwar", 20, "Local", "AR", 44, 46, "D", false, true, traits = listOf("os")),
        RawPlayerData("em-23", "Haris Siddiqui", 21, "Local", "AR", 49, 51, "A", false, true, traits = listOf("mv")),
        RawPlayerData("em-24", "Farhan Ali", 19, "Local", "AR", 46, 44, "N", false, true, traits = listOf("m")),
        RawPlayerData("em-25", "Umer Shahzad", 20, "Local", "AR", 55, 50, "N", false, true, traits = listOf("mv")),
        RawPlayerData("em-26", "Adeel Farooq", 22, "Local", "AR", 51, 58, "D", false, true, traits = listOf("os")),
        RawPlayerData("em-27", "Saad Hussain", 20, "Local", "AR", 53, 47, "A", false, true, traits = listOf("ls")),
        RawPlayerData("em-28", "Rizwan Khalid", 19, "Local", "AR", 40, 42, "D", false, true, traits = listOf("m")),
        RawPlayerData("em-29", "Shahbaz Ahmed", 21, "Local", "AR", 44, 55, "N", false, true, traits = listOf("laos")),
        RawPlayerData("em-30", "Junaid Hanif", 22, "Local", "AR", 59, 51, "A", false, true, traits = listOf("mv")),
        RawPlayerData("em-31", "Imtiaz Baloch", 20, "Local", "SB", 40, 58, "N", false, true, traits = listOf("ls")),
        RawPlayerData("em-32", "Salman Rafiq", 21, "Local", "SB", 44, 54, "D", false, true, traits = listOf("os")),
        RawPlayerData("em-33", "Mohsin Ali", 20, "Local", "SB", 49, 49, "A", false, true, traits = listOf("laos")),
        RawPlayerData("em-34", "Younis Qadir", 22, "Local", "SB", 40, 56, "N", false, true, traits = listOf("ls")),
        RawPlayerData("em-35", "Faisal Mehmood", 21, "Local", "SB", 46, 51, "D", false, true, traits = listOf("os")),
        RawPlayerData("em-36", "Asad Niazi", 19, "Local", "SB", 42, 44, "N", false, true, traits = listOf("lac")),
        RawPlayerData("em-37", "Nadeem Arif", 20, "Local", "SB", 43, 59, "A", false, true, traits = listOf("ls")),
        RawPlayerData("em-38", "Tauseef Hussain", 21, "Local", "SB", 47, 54, "D", false, true, traits = listOf("laos")),
        RawPlayerData("em-39", "Amir Javed", 20, "Local", "SB", 45, 52, "N", false, true, traits = listOf("os")),
        RawPlayerData("em-40", "Hassan Zia", 19, "Local", "SB", 40, 47, "A", false, true, traits = listOf("lals")),
        RawPlayerData("em-41", "Zubair Khan", 20, "Local", "BL", 41, 58, "N", false, true, bowlingHand = "R", bowlingStyleLabel = "Fast-Medium Swing", traits = listOf("fbs")),
        RawPlayerData("em-42", "Rashid Mehmood", 21, "Local", "BL", 45, 54, "N", false, true, bowlingHand = "R", bowlingStyleLabel = "Right Arm Fast", traits = listOf("fb")),
        RawPlayerData("em-43", "Fahim Gul", 20, "Local", "BL", 40, 52, "N", false, true, bowlingHand = "L", bowlingStyleLabel = "Left Arm Fast", traits = listOf("fb")),
        RawPlayerData("em-44", "Waseem Shah", 22, "Local", "BL", 44, 56, "N", false, true, bowlingHand = "R", bowlingStyleLabel = "Right Arm Medium Fast", traits = listOf("mv")),
        RawPlayerData("em-45", "Jahangir Ali", 20, "Local", "BL", 41, 50, "N", false, true, bowlingHand = "L", bowlingStyleLabel = "Left Arm Medium Fast", traits = listOf("mv")),
        RawPlayerData("em-46", "Hammad Rafiq", 19, "Local", "BL", 43, 48, "N", false, true, bowlingHand = "R", bowlingStyleLabel = "Right Arm Fast", traits = listOf("fb")),
        RawPlayerData("em-47", "Zohaib Malik", 20, "Local", "BL", 40, 45, "N", false, true, bowlingHand = "L", bowlingStyleLabel = "Left Arm Swing", traits = listOf("fbs")),
        RawPlayerData("em-48", "Noman Shah", 21, "Local", "BL", 40, 59, "N", false, true, bowlingHand = "R", bowlingStyleLabel = "Right Arm Fast", traits = listOf("fb")),
        RawPlayerData("em-49", "Irfan Qureshi", 21, "Local", "BL", 42, 52, "N", false, true, bowlingHand = "R", bowlingStyleLabel = "Right Arm Medium", traits = listOf("m")),
        RawPlayerData("em-50", "Adil Nawaz", 20, "Local", "BL", 45, 48, "N", false, true, bowlingHand = "R", bowlingStyleLabel = "Right Arm Fast", traits = listOf("fb")),
        RawPlayerData("em-51", "Rauf Ahmed", 19, "Local", "BL", 41, 42, "N", false, true, bowlingHand = "L", bowlingStyleLabel = "Left Arm Fast", traits = listOf("fb")),
        RawPlayerData("em-52", "Mansoor Iqbal", 20, "Local", "BL", 42, 44, "N", false, true, bowlingHand = "R", bowlingStyleLabel = "Right Arm Medium", traits = listOf("m")),
        RawPlayerData("em-53", "Asif Hanif", 21, "Local", "BL", 45, 50, "N", false, true, bowlingHand = "R", bowlingStyleLabel = "Right Arm Fast", traits = listOf("fb")),
        RawPlayerData("em-54", "Qasim Ali", 20, "Local", "BL", 41, 57, "N", false, true, bowlingHand = "L", bowlingStyleLabel = "Left Arm Fast", traits = listOf("fb")),
        RawPlayerData("em-55", "Tanveer Hussain", 19, "Local", "BL", 43, 40, "N", false, true, bowlingHand = "R", bowlingStyleLabel = "Right Arm Medium", traits = listOf("m"))
    )

    fun parseRawData(data: List<RawPlayerData>): List<Player> {
        return data.map { p ->
            val mappedRole = if (p.role == "SB") PlayerRole.SPIN_BOWLER else (roleMap[p.role] ?: PlayerRole.BATSMAN)
            val style = styleMap[p.style] ?: BattingStyle.NORMAL
            val subType = p.traits.firstNotNullOfOrNull { bowlingTypeMap[it] } ?: BowlingSubType.NONE
            val weaknesses = p.weakness
                ?.split("&")
                ?.mapNotNull { bowlingTypeMap[it.trim()] }
                ?: emptyList()
            val (batHand, bowlHand) = CoreUtils.resolvePlayerHandedness(
                id = p.id,
                name = p.name,
                bowlingSubType = subType.code,
                bowlingHand = p.bowlingHand
            )
            Player(
                id = p.id,
                name = p.name,
                age = p.age,
                nationality = p.nationality,
                role = mappedRole,
                battingSkill = p.batting,
                secondarySkill = p.bowling,
                style = style,
                battingHand = batHand,
                bowlingHand = p.bowlingHand ?: bowlHand,
                isOpener = p.pos?.contains("OP") == true,
                isForeign = p.isForeign,
                isEmerging = p.isEmerging,
                basePrice = if (p.isEmerging) GameConstants.EMERGING_BASE_PRICE_CR else 0.0,
                isFinisher = p.pos?.contains("Finisher") == true || p.traits.contains("Finisher"),
                isPowerHitter = p.traits.contains("Power Hitter"),
                bowlingSubType = subType,
                weaknesses = weaknesses,
                stats = Format.entries.associateWith { PlayerStats() }
            )
        }
    }

    fun getAutomatedWeakness(player: Player, random: Random = Random.Default): List<BowlingSubType> {
        if (player.weaknesses.isNotEmpty()) return player.weaknesses
        if (player.battingSkill <= 40) return emptyList()
        val pools = listOf(
            BowlingSubType.LS, BowlingSubType.OS, BowlingSubType.LALS,
            BowlingSubType.LAOS, BowlingSubType.LAC, BowlingSubType.FB,
            BowlingSubType.FBS, BowlingSubType.M, BowlingSubType.MV
        )
        val weights = pools.map { 1 }.toMutableList()
        if (player.style == BattingStyle.AGGRESSIVE || player.style == BattingStyle.NA) {
            listOf(BowlingSubType.LS, BowlingSubType.LAC, BowlingSubType.FB).forEach { target ->
                val idx = pools.indexOf(target)
                if (idx != -1) weights[idx] += 3
            }
        } else if (player.style == BattingStyle.DEFENSIVE) {
            listOf(BowlingSubType.FBS, BowlingSubType.MV, BowlingSubType.OS).forEach { target ->
                val idx = pools.indexOf(target)
                if (idx != -1) weights[idx] += 3
            }
        }
        return if (player.battingSkill > 70) {
            val total = weights.sum()
            var r = random.nextInt(total)
            var picked = pools.first()
            for (i in pools.indices) {
                r -= weights[i]
                if (r < 0) {
                    picked = pools[i]
                    break
                }
            }
            listOf(picked)
        } else {
            emptyList()
        }
    }

    fun getAllPlayers(seed: Long = 2026L): List<Player> {
        val random = Random(seed)
        val all = buildList {
            addAll(parseRawData(RAW_DATA_INTERNATIONAL))
            addAll(parseRawData(InternationalRoster.PART_1))
            addAll(parseRawData(InternationalRoster.PART_2))
            addAll(parseRawData(RAW_DATA_SPINNERS))
            addAll(parseRawData(RAW_DATA_ALLROUNDERS))
            addAll(parseRawData(RAW_DATA_WK))
            addAll(parseRawData(RAW_DATA_FAST))
            addAll(parseRawData(RAW_DATA_BT))
            addAll(parseRawData(RAW_DATA_EMERGING))
        }
        return all.map { it.copy(weaknesses = getAutomatedWeakness(it, random)) }
    }
}
