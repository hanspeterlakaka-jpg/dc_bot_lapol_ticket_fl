require('dotenv').config();
const {
  Client,
  GatewayIntentBits,
  ChannelType,
  PermissionFlagsBits,
  EmbedBuilder,
  ActionRowBuilder,
  StringSelectMenuBuilder,
  ButtonBuilder,
  ButtonStyle,
} = require('discord.js');

const transcripts = require('discord-html-transcripts');

/* ================= CLIENT ================= */

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.MessageContent,
  ],
});

/* ================= IDS ================= */

const PUBLIC_PANEL = '1438924278920642702';
const INTERNAL_PANEL = '1438924338970624217';
const TRANSCRIPT_CHANNEL = '1438924259463401522';

/* ================= STATE ================= */

let publicCounter = 0;
let internalCounter = 0;

const ticketClaimedBy = {};
const ticketBaseName = {};

/* ================= HELPER ================= */

function ticketEmbed(title, description) {
  return new EmbedBuilder()
    .setTitle(title)
    .setDescription(description)
    .setColor(0x1f3a5f)
    .setFooter({ text: 'Landespolizei Düsseldorf' })
    .setTimestamp();
}

function pad(num) {
  return num.toString().padStart(4, '0');
}

function buildMenu(id, categories) {
  return new StringSelectMenuBuilder()
    .setCustomId(id)
    .setPlaceholder('Kategorie auswählen')
    .addOptions(
      Object.entries(categories).map(([key, c]) => ({
        label: c.label,
        description: c.description,
        value: key,
      }))
    );
}

/* ================= BEGRÜSSUNGSTEXTE ================= */

const GREETINGS = {
  bewerbung: user => `
Sehr geehrte/r ${user},

vielen Dank für Ihr Interesse an einem beruflichen Werdegang bei der Landespolizei Düsseldorf.
Mit der Erstellung dieses Tickets haben Sie einen offiziellen Kommunikationsweg gewählt.

Bitte schildern Sie Ihr Anliegen möglichst vollständig und nachvollziehbar.
Geben Sie relevante Informationen zu Ihrer Person, Ihrem aktuellen Status sowie zu Ihrer Anfrage an.

Alle Angaben werden dokumentiert und durch zuständige Stellen geprüft.
Unvollständige Angaben können die Bearbeitungsdauer verlängern.

Mit freundlichen Grüßen  
Ihre Leitungsebene
`,

  praktikum: user => `
Sehr geehrte/r ${user},

vielen Dank für Ihr Interesse an einem Praktikum bei der Landespolizei Düsseldorf.
Dieses Ticketsystem dient der strukturierten Bearbeitung Ihrer Anfrage.

Bitte teilen Sie uns den gewünschten Zeitraum, Ihre Schule oder Ihren Ausbildungsberuf
sowie den angestrebten Einsatzbereich mit.

Ihre Angaben werden dokumentiert und durch die zuständigen Stellen geprüft.
Mehrfachanfragen zum selben Anliegen sind zu vermeiden.

Mit freundlichen Grüßen  
Ihre Leitungsebene
`,

  beschwerde: user => `
Sehr geehrte/r ${user},

Ihr Anliegen wurde über dieses Ticketsystem ordnungsgemäß erfasst.
Dieses System dient der sachlichen und nachvollziehbaren Bearbeitung von Beschwerden.

Bitte schildern Sie den Sachverhalt vollständig, wahrheitsgemäß und sachlich.
Benennen Sie beteiligte Personen, Zeitpunkte und relevante Umstände.

Alle Angaben unterliegen der Dokumentationspflicht.
Die Bearbeitung erfolgt ausschließlich durch autorisierte Stellen.

Mit freundlichen Grüßen  
Ihre Leitungsebene
`,

  dienst: user => `
Sehr geehrte/r ${user},

Ihr Ticket zu einem Anliegen des höheren Dienstes wurde eröffnet.
Dieses System stellt einen geregelten Kommunikationsweg dar.

Bitte formulieren Sie Ihr Anliegen präzise und nachvollziehbar.
Vermeiden Sie unklare oder unvollständige Angaben.

Die Bearbeitung erfolgt durch hierzu befugte Stellen.
Alle Inhalte werden dokumentiert und archiviert.

Mit freundlichen Grüßen  
Ihre Leitungsebene
`,

  leitung: user => `
Sehr geehrte/r ${user},

Ihr Anliegen an die Leitungsebene wurde ordnungsgemäß erfasst.
Dieses Ticketsystem gewährleistet eine strukturierte und nachvollziehbare Bearbeitung.

Bitte schildern Sie den Sachverhalt vollständig und nachvollziehbar.
Alle Angaben werden dokumentiert und geprüft.

Die Bearbeitung erfolgt ausschließlich durch autorisierte Stellen.
Unvollständige Angaben können zu Verzögerungen führen.

Mit freundlichen Grüßen  
Ihre Leitungsebene
`,

  befkom: user => `
Sehr geehrte/r ${user},

Ihr Anliegen an die Beförderungskommission wurde ordnungsgemäß erfasst.
Dieses Ticketsystem gewährleistet eine strukturierte und nachvollziehbare Bearbeitung.

Bitte schildern Sie den Sachverhalt vollständig und nachvollziehbar.
Alle Angaben werden dokumentiert und geprüft.

Die Bearbeitung erfolgt ausschließlich durch autorisierte Stellen.
Unvollständige Angaben können zu Verzögerungen führen.

Mit freundlichen Grüßen  
Ihre Leitungsebene
`,

  za3: user => `
Sehr geehrte/r ${user},

Ihr Anliegen an das Dezernat Zentarle Aufgaben 3 wurde ordnungsgemäß erfasst.
Dieses Ticketsystem gewährleistet eine strukturierte und nachvollziehbare Bearbeitung.

Bitte schildern Sie den Sachverhalt vollständig und nachvollziehbar.
Alle Angaben werden dokumentiert und geprüft.

Die Bearbeitung erfolgt ausschließlich durch autorisierte Stellen.
Unvollständige Angaben können zu Verzögerungen führen.

Mit freundlichen Grüßen  
Ihre Leitungsebene
`,

  za2: user => `
Sehr geehrte/r ${user},

Ihr Anliegen an das Dezernat Zentarle Aufgaben 2 wurde ordnungsgemäß erfasst.
Dieses Ticketsystem gewährleistet eine strukturierte und nachvollziehbare Bearbeitung.

Bitte schildern Sie den Sachverhalt vollständig und nachvollziehbar.
Alle Angaben werden dokumentiert und geprüft.

Die Bearbeitung erfolgt ausschließlich durch autorisierte Stellen.
Unvollständige Angaben können zu Verzögerungen führen.

Mit freundlichen Grüßen  
Ihre Leitungsebene
`,

  za1: user => `
Sehr geehrte/r ${user},

Ihr Anliegen an das Dezernat Zentarle Aufgaben 1 wurde ordnungsgemäß erfasst.
Dieses Ticketsystem gewährleistet eine strukturierte und nachvollziehbare Bearbeitung.

Bitte schildern Sie den Sachverhalt vollständig und nachvollziehbar.
Alle Angaben werden dokumentiert und geprüft.

Die Bearbeitung erfolgt ausschließlich durch autorisierte Stellen.
Unvollständige Angaben können zu Verzögerungen führen.

Mit freundlichen Grüßen  
Ihre Leitungsebene
`,

  ibewerbung: user => `
Sehr geehrte/r ${user},

Wir freuen uns, dass Sie sich entschieden haben, eine neue Funktion innerahlb der Landespolizei zu unterstützen.
Bitte reichen Sie zur bearbeitung ein Motivationschreiben, sowie ihren Lebenslauf ein.

Die Bearbeitung erfolgt ausschließlich durch autorisierte Stellen.
Unvollständige Angaben können zu Verzögerungen führen.

Wir wünschen Ihnen viel Erfolg

Mit freundlichen Grüßen  
Ihre Leitungsebene
`,

};

/* ================= KATEGORIEN ================= */

const PUBLIC_CATEGORIES = {
  bewerbung: {
    label: 'Bewerbungsticket',
    description: 'Bewerbungen und Rückfragen zum Polizeidienst',
    parent: '1438924132065611857',
    greeting: GREETINGS.bewerbung,
    roles: {
      view: ['1438923803970371746'],
      ping: ['1438923913160818740'],
    },
  },

  praktikum: {
    label: 'Praktikumsticket',
    description: 'Anfragen zu Praktika',
    parent: '1438975368722780292',
    greeting: GREETINGS.praktikum,
    roles: {
      view: ['1438923803970371746'],
      ping: ['1438923913160818740'],
    },
  },

  beschwerde: {
    label: 'Dienstaufsichtsbeschwerdeticket',
    description: 'Dienstaufsichtsbeschwerden',
    parent: '1438924079544406149',
    greeting: GREETINGS.beschwerde,
    roles: {
      view: ['1438923803970371746'],
      ping: ['1438923917690540082'],
    },
  },

  dienst: {
    label: 'Höherer Polizeivollzugsdienst',
    description: 'Sensible oder organisatorische Anliegen',
    parent: '1438924090877546516',
    greeting: GREETINGS.dienst,
    roles: {
      view: ['1438923803970371746'],
      ping: ['1438923803970371746'],
    },
  },

  leitung: {
    label: 'Leitungsebenenticket',
    description: 'Anliegen an die höchste Instanz der Landespolizei Düsseldorf',
    parent: '1438924123010109591',
    greeting: GREETINGS.leitung,
    roles: {
      view: ['1438923803970371746'],
      ping: ['1438923793073438733'],
    },
  },
};

const INTERNAL_CATEGORIES = {
  intern_bewerbung: {
    label: 'Interne Bewerbung',
    description: 'Dienstinternes Bewerbungsticket',
    parent: '1439665143842869389',
    greeting: GREETINGS.ibewerbung,
    roles: {
      view: [
        '1438923855958901018',
        '1438923860421513297',
        '1438923861482541327',
      ],
      ping: [
        '1438923855958901018',
        '1438923860421513297',
        '1438923861482541327',
      ],
    },
  },

  za1: {
    label: 'Dezernat ZA1 – (Rechtsabteilung)',
    description: 'Rechtliche Angelegenheiten',
    parent: '1439664238120534157',
    greeting: GREETINGS.za1,
    roles: {
      view: ['1438923904537329845'],
      ping: ['1438923904537329845'],
    },
  },

  za2: {
    label: 'Dezernat ZA2 – (Personalabteilung)',
    description: 'Personalangelegenheiten',
    parent: '1439663969064321096',
    greeting: GREETINGS.za2,
    roles: {
      view: ['1438923905594294322'],
      ping: ['1438923905594294322'],
    },
  },

  za3: {
    label: 'Dezernat ZA3 – (Aus- & Fortbildung)',
    description: 'Aus- und Fortbildungsfragen',
    parent: '1439664412712632472',
    greeting: GREETINGS.za3,
    roles: {
      view: ['1438923896597385346'],
      ping: ['1438923896597385346'],
    },
  },

  befo: {
    label: 'Beförderungskommission',
    description: 'Beförderungsangelegenheiten',
    parent: '1461082942343217216',
    greeting: GREETINGS.befkom,
    roles: {
      view: ['1438923918684590140'],
      ping: ['1438923918684590140'],
    },
  },
};

/* ================= READY ================= */

client.once('ready', async () => {
  console.log(`✅ Bot online als ${client.user.tag}`);

  await (await client.channels.fetch(PUBLIC_PANEL)).send({
    embeds: [
      ticketEmbed(
        'Kontaktmöglichkeit der Landespolizei Düsseldorf – Polizeipräsidium Mitte',
        'Sehr geehrte Damen und Herren,\n\nwillkommen im offiziellen Ticketsystem der Landespolizei Düsseldorf. '

        + 'Dieses digitale Ticketsystem bietet Ihnen eine zentrale Möglichkeit, dienstliche und organisatorische Anliegen strukturiert und nachvollziehbar an die Landespolizei Düsseldorf zu übermitteln.\n\n'
        
        + 'Ziel des Systems ist eine transparente und geordnete Bearbeitung Ihrer Anfrage. Alle eingehenden Tickets werden dokumentiert und ausschließlich von hierfür zuständigen und autorisierten Stellen bearbeitet.\n\n'
       
        +  'Bitte wählen Sie die passende Kategorie sorgfältig aus. Eine falsche Zuordnung kann die Bearbeitung verzögern oder zur Schließung des Tickets führen. Alle übermittelten Informationen werden gemäß den geltenden Vorgaben verarbeitet und archiviert.\n\n'

        + ' Die Bearbeitungsdauer ist abhängig vom Anfrageaufkommen sowie von dienstlichen Rahmenbedingungen. Um eine zügige Bearbeitung zu ermöglichen, bitten wir von Mehrfachanfragen zum selben Sachverhalt abzusehen.\n\n'
      
        +  'Bitte beachten Sie:\nAlle Tickets werden dokumentiert und archiviert.\n\n'

        + 'Mit dem Erstellen eines Tickets erklären Sie sich mit der Verarbeitung, Dokumentation und internen Weitergabe Ihrer Angaben einverstanden.\n\n'
      
        + 'Für Rückfragen stehen wir Ihnen gerne zur Verfügung.\n\nMit freundlichen Grüßen\nIhre Landespolizei Düsseldorf\n\n'


        + 'Hinweis:\nDieses Ticketsystem ersetzt keine Notrufnummern oder akuten Meldewege.',
     
      ),
    ],
    components: [
      new ActionRowBuilder().addComponents(
        buildMenu('public_ticket', PUBLIC_CATEGORIES)
      ),
    ],
  });

  await (await client.channels.fetch(INTERNAL_PANEL)).send({
    embeds: [
      ticketEmbed(
        'Internes Ticketsystem – Landespolizei Düsseldorf',
        'Sehr geehrte Kolleginnen und Kollegen,\n\nwillkommen im internen Ticketsystem der Landespolizei Düsseldorf.\n\n'

        + 'Dieses digitale Ticketsystem bietet Ihnen eine zentrale Möglichkeit, dienstliche und organisatorische Anliegen strukturiert und nachvollziehbar an die zuständigen Stellen innerhalb der Landespolizei Düsseldorf zu übermitteln.\n\n'
      
        + 'Ziel des Systems ist eine transparente und geordnete Bearbeitung Ihrer Anfrage. Alle eingehenden Tickets werden dokumentiert und ausschließlich von hierfür zuständigen und autorisierten Stellen bearbeitet.\n\n'
       
        +  'Bitte wählen Sie die passende Kategorie sorgfältig aus. Eine falsche Zuordnung kann die Bearbeitung verzögern oder zur Schließung des Tickets führen. Alle übermittelten Informationen werden gemäß den geltenden Vorgaben verarbeitet und archiviert.\n\n'
      
        + 'Die Bearbeitungsdauer ist abhängig vom Anfrageaufkommen sowie von dienstlichen Rahmenbedingungen. Um eine zügige Bearbeitung zu ermöglichen, bitten wir von Mehrfachanfragen zum selben Sachverhalt abzusehen.\n\n'
      
        +  'Bitte beachten Sie:\nAlle Tickets werden dokumentiert und archiviert.\n\n'

        + 'Mit dem Erstellen eines Tickets erklären Sie sich mit der Verarbeitung, Dokumentation und internen Weitergabe Ihrer Angaben einverstanden.\n\n'

        + 'Dieses System ersetzt keine unmittelbaren dienstlichen Weisungen, Führungswege oder Eilmeldungen. In zeitkritischen Fällen sind die vorgesehenen dienstlichen Kommunikationswege zu nutzen.\n\n'
      
        + 'Mit der Erstellung eines Tickets erklären Sie sich mit der internen Verarbeitung, Dokumentation sowie der Weitergabe Ihrer Angaben an zuständige Organisationseinheiten einverstanden.\n\n'

        + 'Für Rückfragen stehen wir Ihnen gerne zur Verfügung.\n\nMit freundlichen Grüßen\nIhre Leitungsebene'

      ),
    ],
    components: [
      new ActionRowBuilder().addComponents(
        buildMenu('internal_ticket', INTERNAL_CATEGORIES)
      ),
    ],
  });
});

/* ================= INTERACTIONS ================= */

client.on('interactionCreate', async interaction => {
  if (interaction.isStringSelectMenu()) {
    const isInternal = interaction.customId === 'internal_ticket';
    const categories = isInternal ? INTERNAL_CATEGORIES : PUBLIC_CATEGORIES;
    const cfg = categories[interaction.values[0]];

    const number = pad(isInternal ? ++internalCounter : ++publicCounter);
    const baseName = `ticket-${number}`;

    const channel = await interaction.guild.channels.create({
      name: baseName,
      type: ChannelType.GuildText,
      parent: cfg.parent,
      permissionOverwrites: [
        {
          id: interaction.guild.id,
          deny: [PermissionFlagsBits.ViewChannel],
        },
        {
          id: interaction.user.id,
          allow: [
            PermissionFlagsBits.ViewChannel,
            PermissionFlagsBits.SendMessages,
          ],
        },
        ...(cfg.roles.view || []).map(r => ({
          id: r,
          allow: [
            PermissionFlagsBits.ViewChannel,
            PermissionFlagsBits.SendMessages,
          ],
        })),
      ],
    });

    ticketBaseName[channel.id] = baseName;

    const pings = (cfg.roles.ping || []).map(r => `<@&${r}>`).join(' ');
    if (pings) {
      const msg = await channel.send(`${interaction.user} ${pings}`);
      setTimeout(() => msg.delete().catch(() => {}), 2000);
    }

    await channel.send({
      embeds: [
        ticketEmbed('Ticket eröffnet', cfg.greeting(interaction.user)),
      ],
      components: [
        new ActionRowBuilder().addComponents(
          new ButtonBuilder()
            .setCustomId('claim')
            .setLabel('Ticket übernehmen')
            .setStyle(ButtonStyle.Primary),
          new ButtonBuilder()
            .setCustomId('close')
            .setLabel('Ticket schließen')
            .setStyle(ButtonStyle.Secondary),
          new ButtonBuilder()
            .setCustomId('delete')
            .setLabel('Ticket löschen')
            .setStyle(ButtonStyle.Danger)
        ),
      ],
    });

    return interaction.reply({
      content: `✅ Ticket erstellt: ${channel}`,
      ephemeral: true,
    });
  }

  if (!interaction.isButton()) return;
  await interaction.deferReply({ ephemeral: true });

  const channel = interaction.channel;

  if (interaction.customId === 'claim') {
    if (!ticketClaimedBy[channel.id]) {
      ticketClaimedBy[channel.id] = interaction.user.id;
      await channel.setName(
        `${ticketBaseName[channel.id]} | ${interaction.member.displayName}`
      );
      await channel.send({
        embeds: [
          ticketEmbed(
            'Ticket übernommen',
            `Bearbeiter: ${interaction.user}`
          ),
        ],
      });
      return interaction.editReply('Ticket übernommen.');
    } else {
      delete ticketClaimedBy[channel.id];
      await channel.setName(ticketBaseName[channel.id]);
      await channel.send({
        embeds: [
          ticketEmbed(
            'Ticket freigegeben',
            `${interaction.user} hat das Ticket freigegeben.`
          ),
        ],
      });
      return interaction.editReply('Ticket freigegeben.');
    }
  }

  if (interaction.customId === 'close') {
    await channel.setName(`${ticketBaseName[channel.id]}-geschlossen`);
    await channel.send({
      embeds: [
        ticketEmbed(
          'Ticket geschlossen',
          `Geschlossen durch ${interaction.user}`
        ),
      ],
    });
    return interaction.editReply('Ticket geschlossen.');
  }

  if (interaction.customId === 'delete') {
    const transcript = await transcripts.createTranscript(channel, {
      fileName: `${channel.name}.html`,
    });
    await (
      await interaction.guild.channels.fetch(TRANSCRIPT_CHANNEL)
    ).send({ files: [transcript] });

    setTimeout(() => channel.delete().catch(() => {}), 2000);
    return interaction.editReply('Ticket wird gelöscht.');
  }
});

/* ================= LOGIN ================= */

client.login(process.env.DISCORD_TOKEN);
