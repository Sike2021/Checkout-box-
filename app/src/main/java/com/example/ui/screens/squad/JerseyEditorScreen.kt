package com.example.ui.screens.squad

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawing
import androidx.compose.material3.minimumInteractiveComponentSize
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.AutoAwesome
import androidx.compose.material.icons.filled.Check
import androidx.compose.material.icons.filled.InvertColors
import androidx.compose.material.icons.filled.Search
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FilterChipDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.R
import com.example.data.KitCatalog
import com.example.model.Format
import com.example.model.JerseyCollarStyle
import com.example.model.Team
import com.example.model.TeamKit
import com.example.ui.components.BroadcastGlassCard
import com.example.ui.components.BroadcastStudioBackdrop
import com.example.ui.components.CricketerPreview
import com.example.ui.components.JerseyCanvas
import com.example.ui.components.SectionHeading
import com.example.ui.theme.BarlowCondensedFamily
import com.example.ui.theme.BroadcastAmber
import com.example.ui.theme.BroadcastBorderSubtle
import com.example.ui.theme.BroadcastEmerald
import com.example.ui.theme.BroadcastFuchsia
import com.example.ui.theme.DarkMuted
import com.example.ui.theme.JetBrainsMonoFamily
import com.example.ui.theme.parseHexColor

@Composable
fun JerseyEditorScreen(
    teams: List<Team>,
    initialTeamId: String,
    onSaveKit: (teamId: String, format: Format, slot: String, kit: TeamKit, applyAllFormats: Boolean) -> Unit,
    onBack: () -> Unit
) {
    BackHandler(onBack = onBack)

    var selectedTeamId by remember { mutableStateOf(initialTeamId) }
    var selectedFormat by remember { mutableStateOf(Format.T20) }
    var slot by remember { mutableStateOf("homeKit") }
    var previewMode by remember { mutableStateOf("front") }
    var activeTab by remember { mutableStateOf("colors") }
    var patternCat by remember { mutableStateOf("ALL") }
    var patternSearch by remember { mutableStateOf("") }
    var colorTarget by remember { mutableStateOf("primary") }
    var statusNotice by remember { mutableStateOf<String?>(null) }

    val currentTeam = teams.firstOrNull { it.id == selectedTeamId } ?: teams.firstOrNull()
    var draftKit by remember(selectedTeamId, selectedFormat, slot) {
        mutableStateOf(KitCatalog.getTeamFormatKit(currentTeam, selectedFormat, slot))
    }

    val filteredPatterns = remember(patternCat, patternSearch) {
        val q = patternSearch.trim().lowercase()
        KitCatalog.JERSEY_PATTERNS.filter {
            (patternCat == "ALL" || it.category == patternCat) &&
                (q.isEmpty() || it.name.lowercase().contains(q) || it.category.lowercase().contains(q))
        }
    }

    BroadcastStudioBackdrop {
        Column(
            modifier = Modifier
                .fillMaxSize()
                .windowInsetsPadding(WindowInsets.safeDrawing)
                .padding(horizontal = 14.dp, vertical = 10.dp),
            horizontalAlignment = Alignment.CenterHorizontally
        ) {
            // Header
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .widthIn(max = 680.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween
            ) {
                IconButton(onClick = onBack, modifier = Modifier.testTag("jersey_back_button")) {
                    Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = stringResource(R.string.cd_back), tint = Color.White)
                }
                Column(horizontalAlignment = Alignment.CenterHorizontally, modifier = Modifier.weight(1f)) {
                    Text(
                        text = stringResource(R.string.jersey_editor_title).uppercase(),
                        fontFamily = BarlowCondensedFamily,
                        fontWeight = FontWeight.ExtraBold,
                        fontSize = 24.sp,
                        letterSpacing = 1.2.sp,
                        color = Color.White
                    )
                    Text(
                        text = "${currentTeam?.name ?: "Franchise"} · ${selectedFormat.shortLabel} ${if (slot == "homeKit") "HOME" else "AWAY"}",
                        fontFamily = JetBrainsMonoFamily,
                        fontSize = 10.sp,
                        color = BroadcastAmber
                    )
                }
                Button(
                    onClick = {
                        currentTeam?.let {
                            onSaveKit(it.id, selectedFormat, slot, draftKit, false)
                            statusNotice = "Saved ${selectedFormat.shortLabel} ${if (slot == "homeKit") "Home" else "Away"} kit"
                        }
                    },
                    shape = RoundedCornerShape(10.dp),
                    colors = ButtonDefaults.buttonColors(containerColor = BroadcastEmerald),
                    contentPadding = PaddingValues(horizontal = 12.dp, vertical = 8.dp),
                    modifier = Modifier.testTag("jersey_save_button")
                ) {
                    Icon(Icons.Filled.Check, contentDescription = null, tint = Color(0xFF052E16), modifier = Modifier.size(16.dp))
                    Spacer(Modifier.width(4.dp))
                    Text("SAVE", fontFamily = BarlowCondensedFamily, fontWeight = FontWeight.ExtraBold, color = Color(0xFF052E16))
                }
            }

            if (statusNotice != null) {
                Spacer(Modifier.height(6.dp))
                Box(
                    modifier = Modifier
                        .fillMaxWidth()
                        .widthIn(max = 680.dp)
                        .clip(RoundedCornerShape(8.dp))
                        .background(BroadcastEmerald.copy(alpha = 0.2f))
                        .border(1.dp, BroadcastEmerald.copy(alpha = 0.5f), RoundedCornerShape(8.dp))
                        .padding(horizontal = 12.dp, vertical = 6.dp)
                ) {
                    Text(statusNotice.orEmpty(), color = BroadcastEmerald, fontSize = 12.sp, fontWeight = FontWeight.SemiBold)
                }
            }

            Spacer(Modifier.height(8.dp))

            LazyColumn(
                modifier = Modifier
                    .fillMaxWidth()
                    .weight(1f)
                    .widthIn(max = 680.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp),
                contentPadding = PaddingValues(bottom = 28.dp)
            ) {
                // Franchise & Format Selectors
                item {
                    Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                        Row(
                            modifier = Modifier.horizontalScroll(rememberScrollState()),
                            horizontalArrangement = Arrangement.spacedBy(6.dp)
                        ) {
                            teams.forEach { t ->
                                FilterChip(
                                    selected = t.id == selectedTeamId,
                                    onClick = { selectedTeamId = t.id; statusNotice = null },
                                    label = { Text(t.name, fontSize = 11.sp, fontWeight = FontWeight.Bold) },
                                    colors = FilterChipDefaults.filterChipColors(
                                        selectedContainerColor = BroadcastFuchsia,
                                        selectedLabelColor = Color.White
                                    )
                                )
                            }
                        }
                        Row(
                            modifier = Modifier.horizontalScroll(rememberScrollState()),
                            horizontalArrangement = Arrangement.spacedBy(6.dp)
                        ) {
                            KitCatalog.STUDIO_FORMAT_SEQUENCE.forEach { f ->
                                FilterChip(
                                    selected = f == selectedFormat,
                                    onClick = { selectedFormat = f; statusNotice = null },
                                    label = { Text(f.shortLabel, fontSize = 11.sp, fontWeight = FontWeight.Bold) },
                                    colors = FilterChipDefaults.filterChipColors(
                                        selectedContainerColor = BroadcastAmber,
                                        selectedLabelColor = Color.Black
                                    )
                                )
                            }
                            FilterChip(
                                selected = slot == "homeKit",
                                onClick = { slot = "homeKit"; statusNotice = null },
                                label = { Text("HOME", fontSize = 11.sp, fontWeight = FontWeight.Bold) },
                                colors = FilterChipDefaults.filterChipColors(
                                    selectedContainerColor = BroadcastEmerald,
                                    selectedLabelColor = Color(0xFF052E16)
                                )
                            )
                            FilterChip(
                                selected = slot == "awayKit",
                                onClick = { slot = "awayKit"; statusNotice = null },
                                label = { Text("AWAY", fontSize = 11.sp, fontWeight = FontWeight.Bold) },
                                colors = FilterChipDefaults.filterChipColors(
                                    selectedContainerColor = Color(0xFF38BDF8),
                                    selectedLabelColor = Color(0xFF082F49)
                                )
                            )
                        }
                    }
                }

                // Live Preview Stage
                item {
                    BroadcastGlassCard(cornerRadius = 18.dp, borderColor = parseHexColor(draftKit.primaryColor).copy(alpha = 0.65f)) {
                        Column(
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(14.dp),
                            horizontalAlignment = Alignment.CenterHorizontally
                        ) {
                            if (previewMode == "player") {
                                CricketerPreview(kit = draftKit, size = 210.dp)
                            } else {
                                JerseyCanvas(
                                    kit = draftKit,
                                    size = 210.dp,
                                    clubCode = currentTeam?.shortName ?: "CM",
                                    view = previewMode,
                                    playerName = "CAPTAIN",
                                    playerNumber = "07",
                                    showTrousers = true
                                )
                            }
                            Spacer(Modifier.height(10.dp))
                            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                listOf("front" to "FRONT", "back" to "BACK", "player" to "PLAYER").forEach { (id, label) ->
                                    val active = previewMode == id
                                    FilterChip(
                                        selected = active,
                                        onClick = { previewMode = id },
                                        label = { Text(label, fontSize = 11.sp, fontWeight = FontWeight.Bold) },
                                        colors = FilterChipDefaults.filterChipColors(
                                            selectedContainerColor = BroadcastFuchsia,
                                            selectedLabelColor = Color.White
                                        )
                                    )
                                }
                            }
                            Spacer(Modifier.height(8.dp))
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.spacedBy(8.dp)
                            ) {
                                OutlinedButton(
                                    onClick = {
                                        draftKit = KitCatalog.randomizeRichKit(currentTeam)
                                        statusNotice = "Randomized kit design"
                                    },
                                    shape = RoundedCornerShape(8.dp),
                                    border = BorderStroke(1.dp, BroadcastAmber.copy(alpha = 0.6f)),
                                    modifier = Modifier.weight(1f).testTag("jersey_randomize_button")
                                ) {
                                    Icon(Icons.Filled.AutoAwesome, contentDescription = null, tint = BroadcastAmber, modifier = Modifier.size(15.dp))
                                    Spacer(Modifier.width(4.dp))
                                    Text("RANDOM", fontSize = 11.sp, color = BroadcastAmber, fontWeight = FontWeight.Bold)
                                }
                                OutlinedButton(
                                    onClick = {
                                        draftKit = KitCatalog.invertKitForAway(draftKit, currentTeam)
                                        statusNotice = "Auto-inverted for Away clash contrast"
                                    },
                                    shape = RoundedCornerShape(8.dp),
                                    border = BorderStroke(1.dp, Color(0xFF38BDF8).copy(alpha = 0.6f)),
                                    modifier = Modifier.weight(1f)
                                ) {
                                    Icon(Icons.Filled.InvertColors, contentDescription = null, tint = Color(0xFF38BDF8), modifier = Modifier.size(15.dp))
                                    Spacer(Modifier.width(4.dp))
                                    Text("INVERT", fontSize = 11.sp, color = Color(0xFF38BDF8), fontWeight = FontWeight.Bold)
                                }
                            }
                        }
                    }
                }

                // Studio Tabs
                item {
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(10.dp))
                            .background(Color(0x55000000))
                            .border(1.dp, BroadcastBorderSubtle, RoundedCornerShape(10.dp))
                            .padding(4.dp),
                        horizontalArrangement = Arrangement.spacedBy(4.dp)
                    ) {
                        listOf("colors" to "COLORS", "patterns" to "52 PATTERNS", "logos" to "BRAND & COLLAR", "banners" to "SPONSOR").forEach { (id, label) ->
                            val active = activeTab == id
                            Box(
                                modifier = Modifier
                                    .weight(1f)
                                    .minimumInteractiveComponentSize()
                                    .clip(RoundedCornerShape(8.dp))
                                    .background(if (active) BroadcastFuchsia else Color.Transparent)
                                    .clickable { activeTab = id }
                                    .padding(vertical = 8.dp),
                                contentAlignment = Alignment.Center
                            ) {
                                Text(
                                    text = label,
                                    fontFamily = BarlowCondensedFamily,
                                    fontWeight = FontWeight.Bold,
                                    fontSize = 12.sp,
                                    color = if (active) Color.White else DarkMuted
                                )
                            }
                        }
                    }
                }

                when (activeTab) {
                    "colors" -> item {
                        BroadcastGlassCard(cornerRadius = 14.dp) {
                            Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                                SectionHeading("Presets")
                                Row(
                                    modifier = Modifier.horizontalScroll(rememberScrollState()),
                                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                                ) {
                                    KitCatalog.CRICKET_COLOR_PALETTES.forEach { pal ->
                                        Row(
                                            modifier = Modifier
                                                .minimumInteractiveComponentSize()
                                                .clip(RoundedCornerShape(10.dp))
                                                .background(Color(0x44000000))
                                                .border(1.dp, BroadcastBorderSubtle, RoundedCornerShape(10.dp))
                                                .clickable {
                                                    draftKit = draftKit.copy(
                                                        primaryColor = pal.primary,
                                                        secondaryColor = pal.secondary,
                                                        patternColor = pal.secondary,
                                                        accentColor = pal.accent,
                                                        trousersColor = pal.pants,
                                                        padsColor = pal.pads,
                                                        helmetColor = pal.helmet,
                                                        capColor = pal.cap
                                                    )
                                                }
                                                .padding(horizontal = 10.dp, vertical = 8.dp),
                                            verticalAlignment = Alignment.CenterVertically,
                                            horizontalArrangement = Arrangement.spacedBy(4.dp)
                                        ) {
                                            Box(Modifier.size(14.dp).clip(CircleShape).background(parseHexColor(pal.primary)))
                                            Box(Modifier.size(14.dp).clip(CircleShape).background(parseHexColor(pal.secondary)))
                                            Text(pal.name.split(" ").first(), fontSize = 11.sp, color = Color.White, fontWeight = FontWeight.Bold)
                                        }
                                    }
                                }

                                SectionHeading("Target Part")
                                Row(
                                    modifier = Modifier.horizontalScroll(rememberScrollState()),
                                    horizontalArrangement = Arrangement.spacedBy(6.dp)
                                ) {
                                    listOf(
                                        "primary" to "Primary",
                                        "secondary" to "Secondary",
                                        "accent" to "Accent",
                                        "trousers" to "Trousers",
                                        "collar" to "Collar",
                                        "number" to "Number"
                                    ).forEach { (id, label) ->
                                        FilterChip(
                                            selected = colorTarget == id,
                                            onClick = { colorTarget = id },
                                            label = { Text(label, fontSize = 11.sp) }
                                        )
                                    }
                                }

                                // Color Swatches Grid (5 per row)
                                KitCatalog.JERSEY_COLOR_SWATCHES.chunked(5).forEach { rowHex ->
                                    Row(
                                        modifier = Modifier.fillMaxWidth(),
                                        horizontalArrangement = Arrangement.SpaceEvenly
                                    ) {
                                        rowHex.forEach { hex ->
                                            Box(
                                                modifier = Modifier
                                                    .minimumInteractiveComponentSize()
                                                    .size(38.dp)
                                                    .clip(CircleShape)
                                                    .background(parseHexColor(hex))
                                                    .border(1.5.dp, Color.White.copy(alpha = 0.4f), CircleShape)
                                                    .clickable {
                                                        draftKit = when (colorTarget) {
                                                            "primary" -> draftKit.copy(primaryColor = hex, sleeveColor = hex)
                                                            "secondary" -> draftKit.copy(secondaryColor = hex, patternColor = hex)
                                                            "accent" -> draftKit.copy(accentColor = hex)
                                                            "trousers" -> draftKit.copy(trousersColor = hex)
                                                            "collar" -> draftKit.copy(collarColor = hex)
                                                            else -> draftKit.copy(jerseyNumberColor = hex)
                                                        }
                                                    }
                                            )
                                        }
                                    }
                                }
                            }
                        }
                    }

                    "patterns" -> item {
                        BroadcastGlassCard(cornerRadius = 14.dp) {
                            Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                                OutlinedTextField(
                                    value = patternSearch,
                                    onValueChange = { patternSearch = it },
                                    placeholder = { Text("Search 52 patterns...", color = DarkMuted) },
                                    leadingIcon = { Icon(Icons.Filled.Search, contentDescription = null, tint = DarkMuted) },
                                    singleLine = true,
                                    colors = OutlinedTextFieldDefaults.colors(
                                        focusedBorderColor = BroadcastEmerald,
                                        unfocusedBorderColor = BroadcastBorderSubtle,
                                        focusedTextColor = Color.White,
                                        unfocusedTextColor = Color.White
                                    ),
                                    modifier = Modifier.fillMaxWidth()
                                )
                                Row(
                                    modifier = Modifier.horizontalScroll(rememberScrollState()),
                                    horizontalArrangement = Arrangement.spacedBy(6.dp)
                                ) {
                                    KitCatalog.PATTERN_CATEGORIES.forEach { cat ->
                                        FilterChip(
                                            selected = patternCat == cat,
                                            onClick = { patternCat = cat },
                                            label = { Text(cat, fontSize = 11.sp) }
                                        )
                                    }
                                }
                                filteredPatterns.chunked(2).forEach { pair ->
                                    Row(
                                        modifier = Modifier.fillMaxWidth(),
                                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                                    ) {
                                        pair.forEach { pat ->
                                            val active = draftKit.patternId == pat.id
                                            Box(
                                                modifier = Modifier
                                                    .weight(1f)
                                                    .minimumInteractiveComponentSize()
                                                    .clip(RoundedCornerShape(10.dp))
                                                    .background(if (active) BroadcastEmerald.copy(alpha = 0.22f) else Color(0x44000000))
                                                    .border(
                                                        1.dp,
                                                        if (active) BroadcastEmerald else BroadcastBorderSubtle,
                                                        RoundedCornerShape(10.dp)
                                                    )
                                                    .clickable {
                                                        draftKit = draftKit.copy(pattern = pat.id, patternId = pat.id)
                                                    }
                                                    .padding(horizontal = 10.dp, vertical = 10.dp)
                                            ) {
                                                Column {
                                                    Text(pat.name, fontSize = 12.sp, fontWeight = FontWeight.Bold, color = Color.White)
                                                    Text(pat.category, fontSize = 10.sp, color = DarkMuted)
                                                }
                                            }
                                        }
                                        if (pair.size == 1) Spacer(Modifier.weight(1f))
                                    }
                                }
                            }
                        }
                    }

                    "logos" -> item {
                        BroadcastGlassCard(cornerRadius = 14.dp) {
                            Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                                SectionHeading("Collar Style")
                                Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                    JerseyCollarStyle.entries.forEach { style ->
                                        FilterChip(
                                            selected = draftKit.collarStyle == style,
                                            onClick = { draftKit = draftKit.copy(collarStyle = style) },
                                            label = { Text(style.name, fontSize = 11.sp) }
                                        )
                                    }
                                }
                                OutlinedTextField(
                                    value = draftKit.clubInitials ?: "",
                                    onValueChange = { draftKit = draftKit.copy(clubInitials = it.take(4).uppercase()) },
                                    label = { Text("Chest Crest Initials (max 4)") },
                                    singleLine = true,
                                    colors = OutlinedTextFieldDefaults.colors(
                                        focusedBorderColor = BroadcastEmerald,
                                        unfocusedBorderColor = BroadcastBorderSubtle,
                                        focusedTextColor = Color.White,
                                        unfocusedTextColor = Color.White
                                    ),
                                    modifier = Modifier.fillMaxWidth()
                                )
                                SectionHeading("Official Apparel Brand")
                                KitCatalog.JERSEY_BRANDS.chunked(2).forEach { pair ->
                                    Row(
                                        modifier = Modifier.fillMaxWidth(),
                                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                                    ) {
                                        pair.forEach { brand ->
                                            val active = draftKit.brandId == brand.id
                                            Box(
                                                modifier = Modifier
                                                    .weight(1f)
                                                    .minimumInteractiveComponentSize()
                                                    .clip(RoundedCornerShape(10.dp))
                                                    .background(if (active) BroadcastAmber.copy(alpha = 0.2f) else Color(0x44000000))
                                                    .border(
                                                        1.dp,
                                                        if (active) BroadcastAmber else BroadcastBorderSubtle,
                                                        RoundedCornerShape(10.dp)
                                                    )
                                                    .clickable {
                                                        draftKit = draftKit.copy(brandId = brand.id, sponsorText = brand.name)
                                                    }
                                                    .padding(10.dp)
                                            ) {
                                                Column {
                                                    Text(brand.shortMark, fontFamily = JetBrainsMonoFamily, fontSize = 10.sp, color = BroadcastAmber, fontWeight = FontWeight.Bold)
                                                    Text(brand.name, fontSize = 11.sp, color = Color.White, fontWeight = FontWeight.SemiBold)
                                                }
                                            }
                                        }
                                        if (pair.size == 1) Spacer(Modifier.weight(1f))
                                    }
                                }
                            }
                        }
                    }

                    else -> item {
                        BroadcastGlassCard(cornerRadius = 14.dp) {
                            Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                                SectionHeading("Front Sponsor Banner")
                                OutlinedTextField(
                                    value = draftKit.sponsorText ?: "",
                                    onValueChange = { draftKit = draftKit.copy(sponsorText = it.take(18)) },
                                    label = { Text("Sponsor Text") },
                                    singleLine = true,
                                    colors = OutlinedTextFieldDefaults.colors(
                                        focusedBorderColor = BroadcastEmerald,
                                        unfocusedBorderColor = BroadcastBorderSubtle,
                                        focusedTextColor = Color.White,
                                        unfocusedTextColor = Color.White
                                    ),
                                    modifier = Modifier.fillMaxWidth()
                                )
                                Text("SPONSOR INK TONE", fontFamily = JetBrainsMonoFamily, fontSize = 10.sp, color = DarkMuted)
                                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                    listOf("light" to "White", "dark" to "Dark", "gold" to "Gold").forEach { (id, label) ->
                                        FilterChip(
                                            selected = draftKit.sponsorColor == id,
                                            onClick = { draftKit = draftKit.copy(sponsorColor = id) },
                                            label = { Text(label, fontSize = 11.sp) }
                                        )
                                    }
                                }
                                Button(
                                    onClick = {
                                        currentTeam?.let {
                                            onSaveKit(it.id, selectedFormat, slot, draftKit, true)
                                            statusNotice = "Applied kit to ALL 5 formats"
                                        }
                                    },
                                    shape = RoundedCornerShape(10.dp),
                                    colors = ButtonDefaults.buttonColors(containerColor = BroadcastFuchsia),
                                    modifier = Modifier.fillMaxWidth()
                                ) {
                                    Text("APPLY TO ALL FORMATS", fontFamily = BarlowCondensedFamily, fontWeight = FontWeight.Bold, fontSize = 15.sp)
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}
