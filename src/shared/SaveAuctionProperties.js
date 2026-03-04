const { PrismaClient } = require("@prisma/client");
const cheerio = require("cheerio");
const axios = require("axios");
const {
  UpdateAuctionPropertiesInfo,
} = require("./UpdateAuctionPropertiesInfo");
const httpClient = axios.create();
httpClient.defaults.timeout = 3000;

class SaveAuctionProperties {
  _prisma = new PrismaClient();
  _timeoutData = [];
  _retries = 0;
  _maxRetries = 5;

  async setDetails(allData) {
    console.log("Start rows details...");
    let index = 0;
    const total = allData.length;
    for (let item of allData) {
      index++;
      try {
        const { data } = await httpClient(item.access_link, { headers: {} });
        const $ = cheerio.load(data);
        this.setDescription($, item);
        this.setPhotoLink($, item);
        this.setAcceptFinancing($, item);
        this.setRegistrationPropertyLink($, item);
        UpdateAuctionPropertiesInfo.info = `${index} de: ${total}`;
      } catch (error) {
        console.error("Error:", error.message);
        this._timeoutData.push(item);
      }
    }
    console.log("Finish rows details...");
  }

  validateFileContent(data) {
    const errorMessage =
      "Arquivo inválido ou vazio, verifique o conteúdo do arquivo no site da Caixa.";
    if (!data || data.length < 1) {
      throw new Error(errorMessage);
    }
    const hasColums =
      data[0].hasOwnProperty("number_property") &&
      data[0].hasOwnProperty("uf") &&
      data[0].hasOwnProperty("city") &&
      data[0].hasOwnProperty("neighborhood") &&
      data[0].hasOwnProperty("address") &&
      data[0].hasOwnProperty("price") &&
      data[0].hasOwnProperty("appraisal_value") &&
      data[0].hasOwnProperty("discount") &&
      data[0].hasOwnProperty("property_type") &&
      data[0].hasOwnProperty("description") &&
      data[0].hasOwnProperty("sale_method") &&
      data[0].hasOwnProperty("access_link") &&
      data[0].hasOwnProperty("accept_financing") &&
      data[0].hasOwnProperty("photo_link") &&
      data[0].hasOwnProperty("registration_property_link");
    if (!hasColums) {
      throw new Error(errorMessage);
    }
  }

  async retryData() {
    if (this._timeoutData.length > 0 && this._retries >= this._maxRetries) {
      console.log(`Retring data time: ${this._retries}`);
      const retries = [];
      for (let item of this._timeoutData) {
        try {
          const { data } = await httpClient(item.access_link, { headers: {} });
          const $ = cheerio.load(data);
          this.setDescription($, item);
          this.setPhotoLink($, item);
          this.setAcceptFinancing($, item);
          this.setRegistrationPropertyLink($, item);
          await this._prisma.auctionProperty.update({
            where: { number_property: item.number_property },
            data: {
              description: item.description,
              photo_link: item.photo_link,
              accept_financing: item.accept_financing,
              registration_property_link: item.registration_property_link,
            },
          });
        } catch (error) {
          console.error("Retry Error:", error.message);
          retries.push(item);
        }
      }
      this._retries++;
      if (retries.length > 0) {
        this._timeoutData = retries;
        this.retryData();
      }
    }
  }

  setDescription($, item) {
    try {
      const descriptionInfoItems = [$($("span")[7]).text()];
      const description = $($(".related-box > p")[1])
        .text()
        .replace("Descrição:", "");
      const hasPrivateArea = descriptionInfoItems[0].indexOf("privativa") > 0;
      if (hasPrivateArea) {
        descriptionInfoItems.push($($("span")[8]).text());
      }
      if (description.length > 1) {
        descriptionInfoItems.push(description);
      }
      item.description = descriptionInfoItems.join(", ");
    } catch {}
  }

  setPhotoLink($, item) {
    try {
      item.photo_link = $("#preview").attr("src");
    } catch {}
  }

  setAcceptFinancing($, item) {
    try {
      item.accept_financing =
        $($(".related-box > p")[2]).text().indexOf("Permite financiamento") > 0;
    } catch {}
  }

  setRegistrationPropertyLink($, item) {
    try {
      item.registration_property_link =
        $(".related-box > span > a")
          .attr("onclick")
          .split("('")[1]
          .replace("')", "") ?? "";
    } catch {}
  }
}

exports.SaveAuctionProperties = SaveAuctionProperties;
