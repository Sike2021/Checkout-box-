package com.example.ui.screens.market

import androidx.activity.compose.BackHandler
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
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.Handshake
import androidx.compose.material.icons.filled.LiveTv
import androidx.compose.material.icons.filled.Lock
import androidx.compose.material.icons.filled.Star
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Text
import androidx.compose.material3.minimumInteractiveComponentSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.R
import com.example.data.CareerSaveData
import com.example.data.InitialData
import com.example.model.Format
import com.example.model.Sponsorship
import com.example.ui.components.BroadcastGlassCard
import com.example.ui.components.BroadcastStudioBackdrop
import com.example.ui.components.SectionHeading
import com.example.ui.components.TagBadge
import com.example.ui.theme.BarlowCondensedFamily
import com.example.ui.theme.BroadcastAmber
import com.example.ui.theme.BroadcastBorderSubtle
import com.example.ui.theme.BroadcastCyan
import com.example.ui.theme.BroadcastEmerald
import com.example.ui.theme.BroadcastFuchsia
import com.example.ui.theme.DarkBadgeBg
import com.example.ui.theme.DarkMuted
import com.example.ui.theme.JetBrainsMonoFamily
import com.example.ui.theme.parseHexColor

@Composable
fun SponsorRoomScreen(
    save: CareerSaveData,
    onSaveSponsorship: (Format, Sponsorship) -> Unit,
    onBack: () -> Unit
) {
    BackHandler(onBack = onBack)

    val coreFormats = remember { listOf(Format.T10, Format.T20, Format.ODI, Format.SHIELD) }
    var selectedFormat by remember { mutableStateOf(save.currentFormat.takeIf { it in coreFormats } ?: Format.T20) }

    val existing = save.sponsorships[selectedFormat.name]
        ?: InitialData.INITIAL_SPONSORSHIPS[selectedFormat]
        ?: Sponsorship("SIKE SPORTS GROUP", selectedFormat.displayName, "#FBBF24", "CricketNow HD")

    var tournamentName by remember(selectedFormat) { mutableStateOf(existing.tournamentName) }
    var sponsorName by remember(selectedFormat) { mutableStateOf(existing.sponsorName) }
    var logoColorHex by remember(selectedFormat) { mutableStateOf(existing.logoColorHex) }
    var tvChannel by remember(selectedFormat) { mutableStateOf(existing.tvChannel) }

    LaunchedEffect(existing.tournamentName, existing.sponsorName, existing.tvChannel) {
        tournamentName = existing.tournamentName
        sponsorName = existing.sponsorName
        logoColorHex = existing.logoColorHex
        tvChannel = existing.tvChannel
    }

    val popularity = save.popularity
    val sponsorAccent = parseHexColor(logoColorHex)

    BroadcastStudioBackdrop {
        Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.TopCenter) {
            Column(modifier = Modifier.fillMaxSize().widthIn(max = 720.dp)) {
                // Header
                Row(
                    modifier = Modifier.fillMaxWidth().padding(horizontal = 12.dp, vertical = 10.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    IconButton(onClick = onBack, modifier = Modifier.testTag("sponsor_back_button")) {
                        Icon(
                            imageVector = Icons.AutoMirrored.Filled.ArrowBack,
                            contentDescription = stringResource(R.string.cd_back),
                            tint = Color.White
                        )
                    }
                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            text = stringResource(R.string.market_sponsors_title).uppercase(),
                            fontFamily = BarlowCondensedFamily,
                            fontWeight = FontWeight.ExtraBold,
                            fontSize = 22.sp,
                            color = Color.White
                        )
                        Text("Broadcast identity, title sponsors & TV rights", fontSize = 11.sp, color = DarkMuted)
                    }
                    Row(
                        modifier = Modifier
                            .clip(RoundedCornerShape(8.dp))
                            .background(DarkBadgeBg)
                            .border(1.dp, BroadcastAmber.copy(alpha = 0.5f), RoundedCornerShape(8.dp))
                            .padding(horizontal = 10.dp, vertical = 6.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(4.dp)
                    ) {
                        Icon(Icons.Filled.Star, contentDescription = "Popularity", tint = BroadcastAmber, modifier = Modifier.size(14.dp))
                        Text("$popularity POP", fontFamily = JetBrainsMonoFamily, fontWeight = FontWeight.Bold, fontSize = 11.sp, color = BroadcastAmber)
                    }
                }

                LazyColumn(
                    modifier = Modifier.weight(1f).fillMaxWidth(),
                    contentPadding = PaddingValues(16.dp),
                    verticalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    // Format Chips
                    item {
                        Row(
                            modifier = Modifier.fillMaxWidth().horizontalScroll(rememberScrollState()),
                            horizontalArrangement = Arrangement.spacedBy(8.dp)
                        ) {
                            coreFormats.forEach { fmt ->
                                val sel = fmt == selectedFormat
                                Box(
                                    modifier = Modifier
                                        .minimumInteractiveComponentSize()
                                        .clip(RoundedCornerShape(10.dp))
                                        .background(if (sel) BroadcastFuchsia else DarkBadgeBg)
                                        .border(1.dp, if (sel) BroadcastFuchsia else BroadcastBorderSubtle, RoundedCornerShape(10.dp))
                                        .clickable { selectedFormat = fmt }
                                        .testTag("sponsor_format_${fmt.name.lowercase()}")
                                        .padding(horizontal = 14.dp, vertical = 8.dp)
                                ) {
                                    Text(fmt.shortLabel, fontFamily = BarlowCondensedFamily, fontWeight = FontWeight.ExtraBold, fontSize = 15.sp, color = Color.White)
                                }
                            }
                        }
                    }

                    // Live Broadcast Identity Preview
                    item {
                        BroadcastGlassCard(cornerRadius = 16.dp, borderColor = sponsorAccent.copy(alpha = 0.7f)) {
                            Column(modifier = Modifier.fillMaxWidth()) {
                                Box(
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .height(6.dp)
                                        .background(Brush.horizontalGradient(listOf(sponsorAccent, BroadcastFuchsia, BroadcastAmber)))
                                )
                                Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                                    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                                        TagBadge(text = "LIVE BROADCAST PREVIEW", color = sponsorAccent)
                                        TagBadge(text = tvChannel.uppercase(), color = BroadcastCyan)
                                    }
                                    Text(
                                        text = "$sponsorName ${tournamentName.ifBlank { selectedFormat.displayName }}".uppercase(),
                                        fontFamily = BarlowCondensedFamily,
                                        fontWeight = FontWeight.ExtraBold,
                                        fontSize = 26.sp,
                                        color = Color.White,
                                        maxLines = 2,
                                        overflow = TextOverflow.Ellipsis
                                    )
                                    Text(
                                        text = "Presented by SIKE GROUP · ${selectedFormat.displayName} (${selectedFormat.overs} Overs)",
                                        fontSize = 11.sp,
                                        color = DarkMuted
                                    )
                                }
                            }
                        }
                    }

                    // Tournament Title Editor
                    item {
                        OutlinedTextField(
                            value = tournamentName,
                            onValueChange = { tournamentName = it },
                            label = { Text("Tournament Name") },
                            singleLine = true,
                            colors = OutlinedTextFieldDefaults.colors(
                                focusedBorderColor = BroadcastAmber,
                                unfocusedBorderColor = BroadcastBorderSubtle,
                                focusedTextColor = Color.White,
                                unfocusedTextColor = Color.White,
                                focusedLabelColor = BroadcastAmber,
                                unfocusedLabelColor = DarkMuted
                            ),
                            modifier = Modifier.fillMaxWidth().testTag("sponsor_tournament_input")
                        )
                    }

                    // Save Button
                    item {
                        Button(
                            onClick = {
                                onSaveSponsorship(
                                    selectedFormat,
                                    Sponsorship(
                                        sponsorName = sponsorName,
                                        tournamentName = tournamentName.ifBlank { selectedFormat.displayName },
                                        logoColorHex = logoColorHex,
                                        tvChannel = tvChannel
                                    )
                                )
                            },
                            colors = ButtonDefaults.buttonColors(containerColor = BroadcastEmerald, contentColor = Color(0xFF0F172A)),
                            modifier = Modifier.fillMaxWidth().testTag("sponsor_save_button")
                        ) {
                            Icon(Icons.Filled.Handshake, contentDescription = "Save Sponsorship", modifier = Modifier.size(18.dp))
                            Spacer(modifier = Modifier.width(6.dp))
                            Text("SAVE BROADCAST DEAL", fontFamily = BarlowCondensedFamily, fontWeight = FontWeight.ExtraBold, fontSize = 15.sp)
                        }
                    }

                    // SIKE GROUP Official Network
                    item { SectionHeading("SIKE GROUP Official Network", BroadcastAmber) }
                    item {
                        Row(
                            modifier = Modifier.fillMaxWidth().horizontalScroll(rememberScrollState()),
                            horizontalArrangement = Arrangement.spacedBy(8.dp)
                        ) {
                            InitialData.SIKE_SPONSOR_PARTNERS.forEach { partner ->
                                Column(
                                    modifier = Modifier
                                        .width(170.dp)
                                        .clip(RoundedCornerShape(10.dp))
                                        .background(parseHexColor(partner.bgColorHex))
                                        .border(1.dp, parseHexColor(partner.textColorHex).copy(alpha = 0.55f), RoundedCornerShape(10.dp))
                                        .padding(10.dp),
                                    verticalArrangement = Arrangement.spacedBy(2.dp)
                                ) {
                                    Text(partner.name, fontWeight = FontWeight.ExtraBold, fontSize = 12.sp, color = parseHexColor(partner.textColorHex), maxLines = 1, overflow = TextOverflow.Ellipsis)
                                    Text(partner.role, fontSize = 10.sp, color = Color.White.copy(alpha = 0.8f), maxLines = 1, overflow = TextOverflow.Ellipsis)
                                }
                            }
                        }
                    }

                    // TV Broadcast Channels
                    item { SectionHeading("TV Broadcast Partner", BroadcastCyan) }
                    items(InitialData.TV_CHANNELS, key = { it.id }) { ch ->
                        val unlocked = popularity >= ch.minPopularity
                        val selected = tvChannel == ch.name
                        val chColor = parseHexColor(ch.colorHex)
                        BroadcastGlassCard(
                            borderColor = if (selected) chColor else BroadcastBorderSubtle,
                            modifier = Modifier
                                .fillMaxWidth()
                                .clickable(enabled = unlocked) { tvChannel = ch.name }
                                .testTag("sponsor_tv_${ch.id}")
                        ) {
                            Row(
                                modifier = Modifier.fillMaxWidth().padding(12.dp),
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(10.dp)
                            ) {
                                Icon(Icons.Filled.LiveTv, contentDescription = ch.name, tint = if (unlocked) chColor else DarkMuted, modifier = Modifier.size(22.dp))
                                Column(modifier = Modifier.weight(1f)) {
                                    Text(ch.name, fontWeight = FontWeight.Bold, fontSize = 14.sp, color = if (unlocked) Color.White else DarkMuted)
                                    Text("${ch.tier} Network · Requires ${ch.minPopularity} Popularity", fontSize = 10.sp, color = DarkMuted)
                                }
                                if (!unlocked) {
                                    Icon(Icons.Filled.Lock, contentDescription = "Locked", tint = DarkMuted, modifier = Modifier.size(18.dp))
                                } else if (selected) {
                                    Icon(Icons.Filled.CheckCircle, contentDescription = "Selected", tint = BroadcastEmerald, modifier = Modifier.size(20.dp))
                                }
                            }
                        }
                    }

                    // Brand Partners
                    item { SectionHeading("Title Sponsor Deals", BroadcastFuchsia) }
                    items(InitialData.BRANDS, key = { it.name }) { brand ->
                        val selected = sponsorName == brand.name
                        val bColor = parseHexColor(brand.colorHex)
                        BroadcastGlassCard(
                            borderColor = if (selected) bColor else BroadcastBorderSubtle,
                            modifier = Modifier
                                .fillMaxWidth()
                                .clickable {
                                    sponsorName = brand.name
                                    logoColorHex = brand.colorHex
                                }
                                .testTag("sponsor_brand_${brand.name.lowercase().replace(" ", "_")}")
                        ) {
                            Row(
                                modifier = Modifier.fillMaxWidth().padding(12.dp),
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(10.dp)
                            ) {
                                Box(
                                    modifier = Modifier
                                        .size(28.dp)
                                        .clip(RoundedCornerShape(6.dp))
                                        .background(bColor)
                                )
                                Column(modifier = Modifier.weight(1f)) {
                                    Text(brand.name, fontWeight = FontWeight.Bold, fontSize = 14.sp, color = Color.White)
                                    Text(brand.role, fontSize = 10.sp, color = DarkMuted)
                                }
                                if (selected) {
                                    Icon(Icons.Filled.CheckCircle, contentDescription = "Selected", tint = BroadcastEmerald, modifier = Modifier.size(20.dp))
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}
