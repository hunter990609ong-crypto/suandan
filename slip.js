'use strict';
/* 看单：把现在这张算单画成 JM INVOICE 的样子（用户要的）。只看、发照片、存照片，不会改到单里的数字。
   公司电话和 email 是用户同意才写进来的（知道网页是公开的）。 */
const LOGO = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAGgAAABfCAIAAACLARXjAAAAAXNSR0IArs4c6QAAAARnQU1BAACxjwv8YQUAAAAJcEhZcwAADsMAAA7DAcdvqGQAACTOSURBVHhe1V15WJRV23+eYWaYgUFGB0VA01G0XFBDsUgxd0Rzx0xzSXClNHNNrF41M3Pft9Q0XNBcIPcNNHHnVRQoU3AFAxJhmGGWZ7bvkh/dnvcB+apvvut6u/+Y62HmrL9zn3s793ngnC4io9FIzxaLBQ8mk8npdNpsNkEQHA6H3W43m812u/1FtX8sceIv/g+kLyM8C4JgMBhsNhtwFARBXPofTq4EjpguKytrzpw57du3b9asmVarbdCgQdu2bSdPnpySkoICT58+/Y+a/0ByGXDgKbPZvGjRogYNGnAMeXh48DzPcVxAQMC8efMePnworvwPJJcB53Q6f/vttwEDBshkMpVKxQKnUCg4jlMqlYDvjTfe+P3330Vi0W63QyD+U8hlwBUUFPTo0UOj0QCsWrVqyWQyT09PqVTq5ubm4+PDcZxMJpNKpWq1ukaNGjdv3kTFvLw8asRqtb5o8b+bXAbcpEmTlEol+EuhUMhkMo7j3NzcOI6TSCTEfe7u7hzH1a5d+/XXXy8sLITOdTqdJSUl4hb/u8llwG3atKlFixZt2rTp0qXL0qVLu3Xr1r1797feeisyMjIsLKx3796TJ0/euXPnkiVLhgwZMnLkyK+++spsNkMswnBhd+5/P7kMOKvV2rdv33ffffe3337DN4mJiZcuXbp///6jR4+wMY1GY3Z29jfffPPVV1+hjMlkKi0txfM/y2RxGXDZ2dkBAQFKpTIiIiI3N7dfv36SMvLw8OA4ztvbe8aMGXl5eaGhoTzPh4SEGAwGnU6HuiaTyVZG4kb/i8llwDmdzoMHD/r6+nIcd+LEidjYWIg5yDie5/fv37948WKg9uTJE6rlcDgAHHka/whyGXCQUNu2bfPw8AgLCzt27BjP81AOHMe1atXq559/VqvVzZo1u3v3rtPpLC4uZi0Scs7E7f63ksuAIyH19ddfcxx34MCBsLAwAOfm5rZly5bRo0dLpdLbt2+zzmylZC8jeqZPqBEShSQc/xLR2hgMBofDIZQRunA4HFRMEISqbSOXAUe8IwjC1KlTBw8evGLFCrDb22+/nZGR0bJly8TExKpHQ0ToVMGDf29fC4Jgs9mqCDRYrVYUMJvNJIUrksuAw5jg5D99+vTUqVOFhYU+Pj5eXl5Tp041m81JSUlOp7OKoYCsVqsgCEajEVxpt9sJRKyN0WgsKiqqAtD/lRwOBxrPz8+3Wq3gO3TNMl3V5ErgQKWlpWArnU43depUjuMePnyIeRoMBnHpP0G0JUWzstvtz549Y7/5M1RaWvoyu8disZBMKCkpMZvNLyvpSuCKiopYB8BkMgmCcO/evRUrVlCZ4uJiIFgF35WUlICzaIao4nA4bDYbloQVgn+P7HY7NofFYqGF+ZNiBOQy4ECAj7YVxvT48WNxuSoJ+0gQBGgDFiM2RPqX5ikicxlhVTBUYueSkhKYR1W37zLgBEEoLi6Oi4ubPn36qFGjYmJiRo8eHR0dPWDAgOnTp0+cODEyMvJf//pXSUlJ1TimpaVNmjQpKipq5MiRffr06du3b1hYWKdOnUJDQwcNGjR27NgTJ06gZNWq+WXEqpQ1a9bExMR07dq1ffv2ISEhERERPXr06N2795gxYz755JOdO3dWIfJcBhzWp379+vDkEVmCDSyVSuE8cBz3/fffVz3n1atXoxbCAQgQKBQKnufx/bhx4yAQqhBAVRD412q1FhUV1apVC3pfpVJJJBIKTKDT8PDwKsbpMuBAr776KmYrl8sxCMTgKFJy7NgxzBnTpiXFuYTT6ZwzZw7qYvSADySXy6VSqbe3d35+/t9Djd34S5cuBWRoHB2Rt8NxnFarrcLicSVwdrs9MDAQc8YI4K5iHADxzJkzrBgmo4nMi2HDhgFrVGTDU8QOBw8eFMm+v0TovXPnzmwX2BYscLVq1SooKBBX/oNcCZzRaMRWpW0lkUgwZ7hfCoXi0qVL7JwFQaC9A3slKCiI3Ft2PmBDfEZHR4v7/ot08+ZNhUKBxj09PQksjBbcp1Aofv75Z3HNP8iVwBUWFvr5+WEEGBPP81hVvoyqVauWnp5O9gRrVUDHXblyBdEU1CLOlcvliJJiYoGBgYgb/w2mg3CYOnUqRuju7o4Hlq8JSuyPSsmVwOXk5NSoUQOcQoyGEeChZs2a9+7dg0RjtyfUhcPh+O6771AeJJVKSVYSmlKpFLGWv+11lZSU+Pn5AR2ch4DQF06X8LBlyxZx5T/IlcDdvXtXpVKRhCLUaM516tTJz88nTsHis1ZubGysSKLRs0gMjR8/vqIv8Sfp0KFDrNohKUzAyWQyDH769Oniyn+QK4HLyMhwd3cn4NijBsy5QYMGsNfZCWOTgvr27UszYXEnop3bpEmT3NxcqvjnyW63v//+++yqEIK0Z+m5Z8+e4vp/kCuBu3nzJq0VBePwJxbz1VdfJTOi4oPBYGjSpAkNndaf1X3VqlWjn+h4+y9RdnZ2zZo1CRqWo7FL2O6CgoLE9f8gVwJ37tw5jACCgxDElx4eHoGBgeA1bEyz2YwHfCYnJwOXlxFrSHMcN2bMGDbuBPeO5WiLxSJymxwOx4IFCzA8MBraZHkNBL2kUCgePXpEDUKk4tmVwJ05cwa9YkysOQY0X331VfTKyjhiuu3bt7NmVEUiFYGWg4KCCgoKSD/A5aQoAGFKyFqtVovFEh4ejtbQF5R1RZJIJFBNqampFL+DI+F64I4dO4Ze2fkTcDKZrHnz5gQWK+Yw208//ZRqVUo8z2OTUvs//fSTIAiYD6thWUOHfHhBEDIzM+EqEIsRcCKRij0rlUr3799PGVYUp3ExcAcOHECvrEolISKRSFq3bs2avnggjoiMjHwx8JcQIENGAMdxCxYsYKMpmBKrrEn5oN8lS5agHZFCkMlkIjMAxPP8smXLqCl2o7gSuJ07d1LfxGjsaMLCwkQcZ7fbwW4WiyUkJIRKVkqstpVKpRKJ5O233yb+opYpdEyooQubzfbWW2+Bj0RCDUGEisBxHDdp0iRaD1bOuBK4zZs3ixiN/sRD9+7dqXsQsg1hypDX8TLCbGlzeXt7K5XKGzduiJxf1v8HiPj1ypUrsJZoVCLFXSmFh4dXjKe6GLi1a9fSsMjlQvcYWZ8+fV52/rJz586qNQO1SfEM2Pdz5syhRuj0AEQd4WHSpEmiBln742VUp04dZPORZnA9cKtWrSLggIKIAQcOHEjrj9MmVLTZbAsWLKjULGAJM/Ty8qJvpFJpp06dWL3JalUccSAAY7VaGzZsWNF243medfIrpQcPHuDU/P8LuK+//pq4pqKs5Xl+xIgR2Kc2mw3Sh7Ztz549WT7leR5SjDwQYg25XM76ZDzPZ2ZmAiPYDbRtySexWCx79+5FCxQrpAWg1DQi9ihdJpOdPXvW4XCgWQBnt9tdCdyCBQtY4P5jLGU0atQoVr6CbDZbYWEhIqBkPEOEv4wHqXFMb+3atQQTtU8rBODGjRtH1aFSRYz2MuXA83xcXBypachoh8PhSuDmz59PC1XpIMaPH88CR9vq6tWrVAYtSKVS1uACd9DciJ3x2bFjR1FeMUWY4U48ePDA39+fyoPjSLdKJJJatWrBdRWtN8rPmDGDBQ6frgRu7ty5NB92YvTwySefoCS6J5dr27ZtmAkLN/nzCoUiJiYGs4JCYJcHVnFGRgZrANtsNvwJ63fLli0ASBQ+QDvvvffehAkT0JRIV+A5IiJCZP26EjiHw/HFF1+wwqjiEGfPnk3lYXyBI6ZMmVKpNQ/g2rVrl5eX98orr5AmZY1q1Jo3bx7bMs0TUb/u3bsTCqK97+7ufubMGQSaQCzfof3XXntN1LgrZZzdbp89e7YIOHrAcOfPn88qBHCEzWbr0qULmVSs9EG+9ahRo5xO56BBg6hBfGKGALFt27YGg4GVAEQpKSkKhYIWgwxMPAQHBxuNxvT0dNamI3ChozQaDbJusR4Yv8uAs9lss2bNQscsR+AB+27x4sUix8Vut9++fdvPz09kIri7u8vLiOf5FStWCILAGnqYGHsAplKpzp49SyxGozKbzR999BE7EtoEQGru3Lk4Mvfx8RG1T8LU3d09MzOTpuliz8FqtcJLrxQ4jHLZsmW0iYgvjh8/TpORyWTscSoQ+fe//424PB2DQvOyUW+O45BrQQoHdgP0NY1HLpezm8DNzS0lJcXhcOh0unr16hGnizYKz/MoRlahK4FzOp2jRo1CfyL2IVzWr1/P2iKwxRctWoRfwV8sKykUiqZNm1ICWe/evakkimGG4JTQ0FCRvoaFhE0qk8kqavywsDBKfOrSpQudAhNe9LlmzRrRxQxXAjdixAgMiFVMrIYVAYc1JE+IJkY7xc3NrW/fvpR9hYQ7YjR2eXAS9PPPP5PLBae1b9++GIxIv4OQw43xDB8+XKR22PKxsbGi8IErgRs8eDCNiR0oniUSyYYNG0TAmUymDh06sJOhuhg65adT1BsbSsQd+Ny0aROredLT06tXr84686zw0mg0SA8F1l9++WXFxaPBDxgwgJp1/Vbt06ePaNr4k1Thxo0bWeUgCMKdO3e8vb2psIhVOY47fPgwiwU8M3ZfY24wU4YPH04RJKfTuWzZMhSmy2SEMs/zI0eOxDDgcsTHx2MAGAOwxuB5nm/evDkMQ6vV6nqO69atG02eNZfom02bNrEcZ7VaYUDBLWVr4UEikWRkZIAjUGvdunVsedqG4JSGDRtmZWUhYGuxWDp06IDWcIREfI3GkfVE90QvXrzI/kpMCo9CrVYjyYqkpyuBa9++Pc2BjY4QKN9++y0LHIQ3G9El4DDuRo0aFRQUUMqQxWK5c+dO7dq1WUOEFQsSiWTbtm1oPykpSS6XsyVRDMPTarWAjG733L9/H/ua1ozahP5F8gbZOq4Erm3btrAYWVanQchkss2bN4uAg1hkU6xQBdUHDRrE2mU47R8yZAhhwa4Q+h00aBC2dkxMDHs6QYTBzJw5E22CnZGXSWkrbEk88Dy/d+9eCrvabDZXAhccHFwFcHK5nICDgLNYLG3btgULEMcRyhzHffrpp+I+/pBc2H1k5SMDDFdiS8uoefPmmDa5CqSRpVLptWvXIOBoqzqdzk6dOr0A+D9B53l+w4YNlCRssVieA4clxUwohgUDkqw+fMmeulek4OBg6kkul4sMcUrPotbu3LlDR5ykztjjzkOHDrH+EzKHs7OzsXdY3kR5mUzm4eFx+vTplJQUnucVCgVxDRQCZH/Dhg3RlNlsJs3jcDjGjBnDen4EN/T4hAkTWH+RYx0UIsqBRtq86PJEpWS1WsHqIFJPrI5HViE1df78eXbarJjHZ0pKCrpGFQi74uLi4OBgqsIqQSwVsmipQaBMf3IcN2zYMAyAPWlzOByzZ88mcckS1rJfv35sFQ5aFgnqBoMBoZ6ioqKcnJy0tLT4+PiDBw9i3MXFxVXcjNTr9QhG0pTYrYqHc+fOsZb9li1bwDhkWLCaxNfXF6lNFK1GBNzhcLAnsKiFnYuufX19PT09CQKlUknKFwXi4+MxZpK2eNi+fTuqiExr/BkUFGSxWAiB5xxns9kOHjy4fv362NjYwYMHd+rUqXHjxnXr1oWzEhAQgNtXoqiDiJ49e6bVakWiQRRAv3btGgljJKmxOpHEHD5DQ0PZS0cIXmOGZ8+eJSzoATMkNhcJCvjqUqnU398fhgWaYjXVtWvXyD9jzRdQ9erVnz59Sqe0z2XcuXPnoIlBon0ulUozMzPNZnPVyWg5OTkBAQGsMmInBsGcmZmJRpCI2atXrxfdMNIKG3b06NFomRVDWD+DwVCnTh0SnTRDOnmhmbPiAozz/vvvY+WwhOxxYl5eXp06dVis8QlWlUql6enpFNQpBw7DRbSaZVRMBreJqma61NRUoM9Og8Wufv36jx8/pkO23377rXHjxiiJybPqj+d5+NV0SkLcgXOZyMhIVnIR32HA9ElKg0oeOHAAwJEDQ8dXRqPxzTffLJ/5H4TGcdSPbMZy4ARBSE1NZfeXQqGAmiPWQ6ZB1RmQe/fuxShpPvSA78PCwtgrSSkpKUqlEv2yE6P5UxYXe7xE89yzZw/lTRKbs59slIVKtmnThkKSxMJ0mGCz2YYMGVJx/GjQzc2NjTM/57isrCw6W2IDsJRQFRERYTQa2bPeirR8+XIUZp0VPAAX8pMh6eEboi+qQgJOpVJR3iCxBglH6P2AgABSAiTjWJgojoJeVCrVxIkT2VQwkvQk6SZPnkzKBHkRLHCQHuVOviAIOp0Ocp1ylEXHtLVr14YlgfeF0NUzvV6P9dfpdP7+/sQ4ojV3d3dXKpVwqmnyM2fOZG0IVrBKJJKQkBDWvxERlMbYsWNZ+U29V/QWMBeJRIJ8iZeRyWTat28fe0QpOmBt06YN7idbrdbnHGe1Wjt06EBReTLf2bes9O/fPyMjg10culz39OlTQgErw1ok1Gx6errFYgHoZrO5f//+WCFWDNEo+/fvzwInssPxZ3x8PKtGWT0IK5IsOIytXbt2WPiXkd1uv3DhgkQiYdOD0QJ6adCgQU5OTrmMwyAmT55c6d4mZSSXyyMjI3GmDXEAiy8vL2/OnDkojyqiUz6shL+/PwaHbfL48WPciBCF1eiU/vPPP2eREkXbgd2zZ89q165d8fIOqWa6bgGaP39+FWY8Gn/y5ImnpydrytA+xWa/desWSpYbwAjvqNVq6pvleeImrVY7aNCgKVOmrFy5cu3atZMnTw4ODmZDslSdchhQfdasWewrWS5duoSfSPHTtsWEf/jhh4qWPTtDMD7YlrL6RQwiisKfP3+eBlCRyDrx9/dnYzyswsHNIJQsd/J1Oh3S04ACqkml0orygiSxqICI11gQVSrVxYsXaXx2ux2ixM3NDdWlUimb/apWq/GeElIFrFFClpfNZtu1axe6IInMqlpWULRp04auhFZKJILatGnDusy0Bhjetm3bsITPgQPTffvtt/gZ64Y50LGT6LhTlDpbo0YNemZ5DTRjxgyINpj+DocDBzTk27OmD8dxzZo1YzOrQKxOx7Nery8sLERuA0lVDBKblDWAp02bRtVfRkAEJyc4D2PlJuaFmw/lJ/kA7vHjx4iriLgdUUZqgoaoVCorTRJnnWq5XN6pUydcH6JrWzabDScjbLNsj++88w7r0rLmCLVAvw4bNgy1aKVJOZQPqCzJHzZ8FQY8fnU4HLhVyEoqclHc3Ny6du36wgDG2losluTkZFJzohNfENniLEG1sZoIDzKZzN/f//Lly2QukZYMDQ2l6tQgbduoqCi2PNWy2WzgQbrWLAjCxo0bwWXsJmD1m1KpbNSoEZUvB6kyAqwHDhzAFAg49qhXq9W+cLkcDgfME4vF8tlnn7HmqOjQlx2TiEjY045u37796dOnwSmwvDCynJwcMq0rEs/zyJQgLquaU37//Xc48FSdmqIJz5o1ixKsKWG4UtLpdL/88gsaRHW68oIGFQoFZCUHyIgKCgrwdh8WMsgs3JukLzHKSnORcR56+vRpEdeYzWaj0UjXIagFaBK0I5fLjx8/jkk6HI7/9a0sdru9X79+1C9OqZVKJa0few6PxajCKMFKIMGHVZVImkJrN2/eLOc4CA6z2QwQDQbD5s2ba9eujcosiNDTuD1acc/i7Xo8z8+cORPv9GK1IchutyOp62UklUofPHhAKRoA7mUuBO56rl69GnVFog3ftGjRAi3Y7Xbk+JTf96zAd+gxJyeHYuiYI3s108fH5+TJk+ValZiOEn6cTue9e/fmzp2Lt12SCKd9yprsUqkU8sXT03P06NFwMESEQSOkvGDBApIGxG7UWvfu3c1mM+lTCuuLW2QoKysrNDQ0ICDAz8+vXr16derUadGiRd26dVu2bBkaGrp69WoUq5rRiIHsdvvJkycXLlw4d+7cxYsXL126dO3atevXr9+yZcvmzZt/+OEHXFKq/LCGrgc8evTo4MGDMTExrVq18vX1rVmzJl7gqNFo/P39tVpt8+bN27Vr171799WrV8MryM/PLykpsVqtol1GoZHk5OS5c+euXLlyzZo1GzZs2LJly/bt2+Pi4nbs2BEXF0dmKu3TqicMZJ88eZKfn4+Xneh0OoxBp9M9ePAAxRCkIM4iQhwXBjZ7ogK/CFVEVwBQvhw4QRBg2VPcho2CoYPCwsK7d+9mZ2c/fPgwNzc3Pz+/qKiIDTQVFxcTw4IoM7KigBeVZIl+Yq9nVUHElRRlA7EHsmiqii1PVJG78Zoi2gfl0RFwBxXCe43Yaui10nmyq4dvLBbL06dPcTggeiEQeFDUHQip4jhjg2pjf2XPoioSvdeF/iTERXpPlG5EBDakBcM9AkrFZt/cwvbFsd+yb12kBF0iaoX1HEFgSRZcKoAvRRFQEszsIZaIMBgYmOLfGELd4uJilARYer3eaDQ+e/ZMp9M9fPjwwYMHRUVFWVlZeXl59+/fz87Ovnv37i+//JKRkZGWlnb9+vXU1NTLly+fOnUqKSkpOTn51KlTP/744+HDhw8ePHj48OG9e/cmJibu3r17z549x48fR1/lW7W0tFSn0z179qywsFCv12dnZz979iw3NzcrK+vOnTtZWVnZZYQ/09LS7ty5c/v27Vu3bmVkZKSmpl68ePHcuXPJZXTixImEhITExMSEhIQdO3bEx8dv27Zt3bp1K1as2Lhx47Jly2JjY7/++usvvvhi9uzZkyZNmjZt2qRJk8aPH//JJ59ERUWNHz9+6NCho0aNGjZs2NChQ4cMGdKrV6/+/fv36tWrZ8+eHTt2DA0Nbd++fWgZ4Q04r7/+elBQUMuWLYOCgho3btygQYPAwEC/MvL393/llVc0Go2Xl5evr69ardZoNOThubm5wWoRpdqpVCqyfqEPKQyB097yU674+Pjg4ODAwMAaNWrUrl27YcOGjRo18vX1rVu3rp+fn5eXl4eHh1qtxn376tWrazQa1rVE66zzJHKP8f4H0ugiT5YIDibdOBIdWbG2ZNWhBxBGSIaxyAuilgkX9CuKEVAQmEilUiUmJpZrVdhBbAlRaczWo4xYs1Cj0Xh4eJCpKQphsm48kUKhoCMhiiaoVCq4vS9zS1iiGAwbmwGgeJWIXC6nkDoBRG4AJu/l5VW9enVvb2+VSqXRaKpXr16tWrXGjRu3adMmKCjozTff7NChw8CBAyMiIvDy3XHjxo0ePXrIkCEzZszAYSmn1+vXrFmDSxheXl4wd5VKpY+Pj6qMatasWatWrWrVqnl5edWsWdPHx6dRo0aNGzfWarX169fHXmjZsmWrVq1CQkKCgoKaNWv2xhtvhIaGtm7d+o033ujcuXPXMurVq1e3bt3CwsJ69uzZu3fv8DLq1atXeHh4ZGTke++9161bt969ew8cOHD06NEjymj48OEffPDBRx999MEHH3z88cfjx4+fOHHixx9//OGHH06fPn3OnDmzZ89etGjR4sWLly9fDuNm06ZNmzdv3rp16969e/fs2bN///7Dhw8fOXJk//79CQkJ58+fv3LlCuTa/fv3c3NzIf50Ol1RUZHFYikpI1KggiCYTCbRFXiI1Occp9Pp9u7di3aTk5Nv3rx5vYxu3LiRmZn54MGD/Pz8p0+fFhQUwATBQZHJZELrsGN0Oh15glCRENtQkaWlpSIrp6LWB8GkQACKXleIFy/S6Kku4hn4RqSs6QAXf7KKi5QmVDa1LFLQrMqCBistLYWB8dzlIn33soQalGa/oZJkapMPL7Ja6C1vNFaRwUGzxdAp1iBqpNLkFRH0pNbpTY6wukVvNWRvyeEB7VD7RqMRr1SCOU3pTGy04vlWJSeBOgNDsf/qA+/30+v1FovFUEaYIZnNJSUlOARAeV0ZkbdQWFgIN4VALywsTEtLu3LlypEjR65fv56SkpKWloYCIL1ev2PHjj179ohMIhr3uXPnVq1aFR8fL0qToIcTJ04sXbp0wYIFn3322cKFC7/55pt169YRL+Me1IgRIz744IPw8PB33313ypQp+/bto6bMZvOUKVO0Wu2sWbPwzezZs+vXr//mm2/++uuvL1wusokfP34cGxu7cOFCpN5gKBkZGRMmTGjZsmXr1q2bNWvWokWLli1bJicnk28watSoVq1arVy5ElwTGRnZrFmzrVu3wmfu0aNHvXr1EhIS0JfJZFq5ciVd2YVaaNiwITm5BoPh8OHD0CQXLlxgeYTs2wkTJkB13r9/n5iCfX01ApyIuEBRBAQEsNYsLhdA0eFTrVYvXboUPGE2m3v27KlUKlUq1ePHj3U6XatWrSiDQqfTPQeOmM7pdB49ehRKio3649BM5Od/9tlnVKBp06YeHh5NmjRBMi3KdO3a1Ww2JyQkoGJcXJzJZILRGxsbizJQ0yqVqm7dullZWSS/cJiAFwhjniJopk2bhmFcuHCBeA0/QfjgCpNarW7btm2HMlq8eDF4DVsK1wTc3d3XrVu3fft2hJI0Gg0dIaanp3t5efE8v3HjxiNHjsC+wWuqnvuq7FtNHA7H/v37YSgcPXqU0Lx58yZGGRYWNmXKlLVr165btw7IYii4uoF3FeC4E0xkMpl27NghkUjUavXVq1fRhSAI06dPBy6xsbHJycm3b99m39TmcDji4uJg1m3atAmuGFLQSK4hA65atWr4fyRQf9SC0+mMiIioUaOGRCI5duwY1QJvAl+wpLu7e1FREfjL09NTqVQitwxsFRUVBVaFyTV8+PDS0lLwWflWJa2xe/duXA6FfWy1Wk0mE+6TymSy/v37U54TRgAphtdS+Pn5CYKAF0uBy5KSkr755huJRNKkSRP2ojcSvJRK5YwZM44fP56UlAROxMQEQdi0aRNsru++++4FGIw7OWbMGJhQt2/fxpfQsNgBpaWlPXr0QEhRq9X269evT58+OEsmDzoqKgr8HhsbO2vWrMDAQKlUGhISgnMiTPPq1asUl5RKpVeuXCEv8PmBNHnRdrs9MTERPPnTTz9hDe12+5kzZzw9PZHJEBgYqNVqJ0yYQPEGs9l84cIFnMmePn26X79+sDbVanV0dDTeABUeHo7hYvFxz5JIJpMtX76c0LFarZs3bwZw27dvFxkTmPyHH36I+OKtW7dIJ7AWSZcuXUh44dX1ly5dop1uMplGjBhBAVrEE9VqNa0TLTPa0Wg0YWFhbNTgOccRJ9tstkOHDiFMfP78eVqc8+fPi84Dhw4dSupMr9c/evQIfNqgQQOUxL9Y4XkeWSkff/wxG5yIiYnB8nh7e3t4eLz22mu4AkEO/86dO+FU4Fo33jZNuJjN5rFjx2KjQceB0dgXK0F6eHh4fPnll8uWLYuLiyOTEIhER0dDvWCccrk8ODiYPTVH5IJumezYsQOcBFieh5VYs2Pjxo0oB7bEKK9evYqtFx0dferUqdTUVAgCtpuwsDBgIZVKO3fuvHXrVgo908tYCWtoNF9f36NHj+bm5hoMBsxKr9dj2rt378a0RcqBIm7IxpdKpTjZILLb7bCEOnbsCJ2DCbJmIDY1WtBoNLt27UISrlarxbxYk5YujpDBhMBfee5IWloatMnSpUvd3d01Gg2Ers1m0+v1ly9fxssTYmNjgTpro2K3Yvfh8g9ObSUSCfaCu7v7rVu3iLVNJhMklEaj+fHHH3U63ZMnT27cuEHmtNPppKyh999/f/fu3QkJCWfPnkU4C+hTGnB0dPT333+fkJCAfCoiurwUExOzZs2aFStWIKUQZDQao6KieJ5v2rSp0+ncv38/vNqJEyeiCwIawEEK4cIOkH0O3K+//lqrVq169epFRUXVrVuX47imTZuy7wS/ePEiNqCPjw98zPDw8B07dsD5QFvsWxoXLVpkNBoxdE9PT19fXzrJh7aaPHkyBsrzPI54fH19U1JSTGXkdDpPnTpFraFrpVLJvtH1888/pwwKKHG1Wp2ZmUlrExERQZkVIG9v76KiItolU6ZMcXNza9iwIY77IiMjYXLp9Xra1FartaSkBMkCN27cwNiA6XPgTp48STnAOPpfuHAh+1r71NRUnLzRINzc3MaOHYsuIVmSkpLoqDA9Pd1qtcbGxmKrhoeH0yYtLS2lu9TgR2xwjUZz7tw5i8UC4Z2UlOTr64tznDp16nh4eDRu3Bin8WDJxMTE0NDQGjVqaLVahCfeeust+ldpgiDs2rWrf//+HTp0GDBgwMCBA995553PP/8c0h1dpKWlzZs377vvvgOUBoNhzpw58+fPx8sosTx2u91gMGRmZqalpaEYHQaUmyOJiYkjR44MCQmJjo7etWuXSIvl5eVNnDjxiy++mDZt2pIlS1atWrVu3TrKo6H3QO/btw9RU3x/796948ePHzt2DG9ihWWDn3JycuBpnTx58vr167du3bp8+TJ+wno6HI5r167dv38/MzMTpxz031pobL///vuTJ0/y8vLy8/Nzc3Mptx/rzR77s2cFrDIsKChAd/iGmJGWmeQS/msGvoTT9uJcFdsETbAxAxD2GtI/WWfeZrOx3iIpPhKCeGANBSpPERQaok6nwxjgY4jK63Q6g8HAutVss6CSkhLRUQP7P0JwniAylbFp6C1qFQP9ROys/wf1PvwfWZ86/gAAAABJRU5ErkJggg==';
const SW = 763, SH = 1080, SK = 3, INK = '#21398a', RED = '#d6001c', COL = [65, 111, 437, 506, 592, 742]; // 纸的大小、放大几倍、表格直线的位置
let slipBlob = null;

const bgName = () => 'Brg2 Emas ' + (v.ups[0] && v.ups[0].k || '916');
// 货名分三段：种类、名字、大小
const nameParts = t => {
  const c = /^(Return 退货|RTG?|RL|Cincin|Loket|Subang|Rantai(?: (?:Tangan|Leher|Kaki))?|Gelang(?: (?:Tangan|Kaki))?|Bangle|Ring|Pendant|Earring|Necklace|Bracelet)(?=\s|$)\s*/i.exec(t), cat = c ? c[1] : ''; let nm = c ? t.slice(c[0].length) : t, sz = '';
  const m = /^(.*\S)\s+(\d+(?:\.\d+)?(?:\s*[-–~]\s*\d+(?:\.\d+)?)?\s*gm?)$/i.exec(nm); if (m) { nm = m[1]; sz = m[2]; }
  return !nm && cat && cat !== 'Return 退货' ? { cat: '', nm: cat, sz } : { cat, nm, sz };
};
/* 每一行写什么：1 到 18 放货，19 Rounding，20 退货。超过 18 样就从下面的行开始，一行挤两个 */
function slipRows() {
  const dot = x => commas(x).replace(/\.$/, ''); // 打了 25. 就写 25
  const L = Array.from({ length: 20 }, () => []), F = c => c === null ? '' : fmt(c).replace('−', '-'), A = [], B = [];
  v.rows.forEach((r, i) => {
    if (!r.q && !r.p && !r.t) return;
    const x = { d: r.neg ? ('Return 退货 ' + (r.d || '').replace(/return|退货?|[()（）]/ig, ' ').replace(/\s+/g, ' ').trim()).trim() : r.d || '', g: r.u !== 'gm' && r.g ? r.g : '', q: r.q ? (r.neg ? '-' : '') + dot(r.q) : '', p: r.p ? dot(r.p) : '', u: r.p ? '/' + r.u : '', t: F(o.lines[i]), n: r.n || 0, c: r.neg ? RED : INK }; // 退货写红色（用户要的）
    if (r.ph && !r.d && !r.neg) x.d = A.length && A[A.length - 1].bg ? '〃' : bgName(), x.bg = 1; // 称重照片没有货名：第一行写 Brg2 Emas 916，下面写 〃（用户定的）
    (r.neg ? B : A).push(x);
  });
  const rnd = o.round ? { d: 'Rounding', g: '', q: '', p: '', u: '', t: F(o.round) } : null;
  const all = [...A, ...B];
  if (all.length && all.every(x => x.n > 0 && x.n <= 20)) { // 扫描的单：照纸上原本的行
    all.forEach(x => L[x.n - 1].push(x));
    const e = [18, 19, 17, 16, 15].find(i => !L[i].length);
    if (L.every(x => x.length < 3) && (!rnd || e !== undefined)) { if (rnd) L[e].push(rnd); return L; }
    L.forEach(x => { x.length = 0; });
  }
  const more = Math.max(0, Math.ceil(B.length / 2) - 1), cap = 18 - more; // 退货多过两个，往上再拿几行
  if (cap < 1 || A.length > cap * 2) return null;
  const two = Math.max(0, A.length - cap); let k = 0;
  for (let i = 0; i < cap && k < A.length; i++) { L[i].push(A[k++]); if (i >= cap - two) L[i].push(A[k++]); }
  if (rnd) L[18].push(rnd);
  const R = [19]; for (let i = 0; i < more; i++) R.unshift(17 - i);
  B.forEach((x, i) => L[R[Math.floor(i / 2)]].push(x));
  return L;
}

function drawSlip(L, logo) {
  const c = document.createElement('canvas'), g = c.getContext('2d');
  c.width = SW * SK; c.height = SH * SK; g.scale(SK, SK); g.fillStyle = '#fff'; g.fillRect(0, 0, SW, SH);
  const font = (z, b) => { g.font = `${b ? 'bold ' : ''}${z}px Arial, Helvetica, sans-serif`; };
  // 写一段字；ps 是 [字, 大小] 几段接在一起；太长就整段缩小，不会写出格子
  const put = (ps, x, y, { a = 'l', max = 999, b = false, c = INK } = {}) => {
    if (!Array.isArray(ps[0])) ps = [ps];
    const wide = k => ps.reduce((s, [t, z]) => { font(z * k, b); return s + g.measureText(t).width; }, 0);
    let w = wide(1), k = 1; if (w > max) { k = max / w; w = wide(k); }
    let X = a === 'r' ? x - w : a === 'c' ? x - w / 2 : x; g.fillStyle = c;
    ps.forEach(([t, z]) => { font(z * k, b); g.fillText(t, X, y); X += g.measureText(t).width; });
  };
  const K = '#000', ln = (x1, y1, x2, y2) => { g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); };
  g.strokeStyle = '#111'; g.lineWidth = 1.4;

  g.drawImage(logo, 64, 44, 104, 95);
  put([['JM JEWELLERY SDN BHD', 22.5]], 181, 76, { b: true, c: K }); font(22.5, true); const nw = g.measureText('JM JEWELLERY SDN BHD').width;
  put(['202101007398 (1407697-H)', 10.5], 187 + nw, 76, { c: K, max: 620 - 187 - nw });
  put(['L10-22, Emerald Residence, Jalan Mutiara Cheras 1, 43200 Cheras, Selangor.', 12], 182, 95, { c: K, max: 440 });
  put(['Office No: +6012-826 0727   Mobile No: +6017-989 0727 (Leo Wong)', 12], 182, 110.4, { c: K, max: 440 });
  put(['Email: jm.jewellery916@gmail.com', 12], 182, 125.8, { c: K, max: 440 });
  g.fillStyle = K; g.fillRect(633, 44, 109, 21); put(['INVOICE', 15], 687.5, 60, { a: 'c', c: '#fff' });
  put(['Customer Name:', 13], 64, 185, { b: true, c: K }); ln(177, 184, 553, 184); put([v.cust || '', 19], 365, 179, { a: 'c', max: 370 });
  put(['Address:', 13], 64, 213, { b: true, c: K }); ln(128, 213, 553, 213); ln(128, 240, 553, 240);
  put(['No: JM (A)', 13.5], 573, 185, { b: true, c: K }); const no = /\d+/.exec(v.no || ''); if (no) put([no[0], 19], 650, 186, { c: '#c0392b', max: 90 });
  put(['Date:', 13], 573, 239, { b: true, c: K }); ln(607, 239, 742, 239); put([(v.date || '').replace(/\/\d\d(\d\d)$/, '/$1'), 18], 674, 234, { a: 'c', max: 130 });

  const Y0 = 249, HH = 37, RH = 27.4, yy = i => Y0 + HH + RH * i, mid = i => (COL[i] + COL[i + 1]) / 2;
  ['Item', 'Description', 'Quantity', 'Unit Price', 'Total (RM)'].forEach((t, i) => put([t, 12.5], mid(i), Y0 + 23, { a: 'c', b: true, c: K }));
  ln(65, Y0, 742, Y0); for (let i = 0; i <= 20; i++) ln(65, yy(i), 742, yy(i)); COL.forEach(x => ln(x, Y0, x, yy(20)));
  // 货名：太长先缩到 13，再长就分两行，还是放不下的才剪掉写 …
  const cut = (t, z, w) => { font(z); if (g.measureText(t).width <= w) return t; let s = t; while (s && g.measureText(s + '…').width > w) s = s.slice(0, -1); return s.trim() + '…'; };
  // 像手写那样：种类（RT、Cincin…）在最左，名字从中间开始、上下对齐，大小（2.6gm）靠右（用户要的）
  const X1 = COL[1] + 7, NX = COL[1] + 78;
  const lay = (t, z, yb, w, c, body) => { // body：名字放得下就一行，放不下由它决定怎样写
    const { cat, nm, sz } = nameParts(t); let R = X1 + w, L = NX; font(z);
    if (sz) { const n = sz.replace(/\s*gm?$/i, ''), a = Math.max(8.5, z * .6), b = a * .8; put([[n, a], ['gm', b]], R, yb, { a: 'r', c }); font(a); R -= g.measureText(n).width + 9; font(b); R -= g.measureText('gm').width; font(z); } // 大小（2.6gm）整个写小（用户要的）
    if (cat) { const k = cat === 'Return 退货' ? z : Math.max(9.5, z * .7); put([cat, k], X1, yb, { c }); font(k); L = Math.max(L, X1 + g.measureText(cat).width + 9); font(z); } // 种类也写小（用户要的）；退货照旧大字
    if (!nm) return; font(z); const W = g.measureText(nm).width;
    if (nm[0] === '〃' && L + 24 + W <= R) L += 24; else if (!cat && L + W > R) L = Math.max(X1, R - W);
    body(nm, L, R - L, W);
  };
  const name = (t, y, w, c = INK) => lay(t, 18, y + 20, w, c, (nm, L, w, W) => {
    if (w / W >= 13 / 18) return put([nm, 18], L, y + 20, { max: w, c });
    font(12.5); let n = nm.length; while (n > 1 && g.measureText(nm.slice(0, n)).width > w) n--;
    const sp = nm.lastIndexOf(' ', n); if (n < nm.length && sp > n * .5) n = sp;
    if (n >= nm.length) return put([nm, 12.5], L, y + 18, { c });
    put([nm.slice(0, n), 12.5], L, y + 12, { c }); put([cut(nm.slice(n).trim(), 12.5, w), 12.5], L, y + 24, { c });
  });
  const half = (t, yb, w, c) => lay(t, 12.5, yb, w, c, (nm, L, w) => put([cut(nm, 12.5, w), 12.5], L, yb, { c }));
  L.forEach((x, i) => {
    const y = yy(i), m = y + 20; put([`${i + 1}.`, 12.5], mid(0), y + 18, { a: 'c', b: true, c: K });
    if (!x.length) return;
    if (x.length < 2) {
      const r = x[0], c = r.c; font(18); if (r.d) name(r.d, y, COL[2] - COL[1] - 14 - (r.g ? g.measureText(`(${r.g}gm)`).width + 9 : 0), c);
      if (r.g) put([[`(${r.g}`, 18], ['gm', 9], [')', 18]], COL[2] - 8, m, { a: 'r', c });
      put([r.q, 18], mid(2), m, { a: 'c', max: 61, c }); put([[r.p, 18], [r.u, 12.6]], mid(3), m, { a: 'c', max: 78, c }); put([r.t, 18], COL[5] - 8, m, { a: 'r', max: 136, c });
      return;
    }
    // 一行两个：前一个贴左上，后一个贴右下；/pcs 只写数字，整数不写 .00（照用户手写的单）
    const [p, q] = x, y1 = y + 12.8, y2 = y + RH - 3.2, U = r => r.u === '/pcs' ? '' : r.u, T = r => r.t.replace(/\.00$/, '');
    if (p.g || q.g) {
      const G = r => [[r.g, 14.5], ['gm', 10.4]]; let w = 0; if (q.g) G(q).forEach(([t, z]) => { font(z); w += g.measureText(t).width; });
      if (q.g) put(G(q), COL[2] - 7, y2, { a: 'r', c: q.c }); if (p.g && q.g) put(['/', 19], COL[2] - 13 - w, y + 20, { a: 'c' }); if (p.g) put(G(p), COL[2] - (q.g ? 19 + w : 7), y1, { a: 'r', c: p.c });
    }
    const gw = p.g || q.g ? 100 : 0, same = !q.d || q.d === p.d || (p.d && q.d === '〃'); // 货名：一样的写一次，不一样的一上一下
    if (same) { if (p.d) name(p.d, y, 312 - gw, p.c); } else { if (p.d) half(p.d, y + 12, 312 - gw, p.c); half(q.d, y + 24, 312 - gw, q.c); }
    const pair = (n, a, b) => { // 两个加起来比格子阔，就一起缩小；最小 12，再长就靠一上一下分开
      const W = (r, k) => r.reduce((s, [t, z]) => { font(z * k); return s + g.measureText(t).width; }, 0), room = COL[n + 1] - COL[n] - 13, k = Math.min(1, Math.max(.83, room / (W(a, 1) + W(b, 1))));
      put(a.map(([t, z]) => [t, z * k]), COL[n] + 5, y1, { c: p.c }); put(b.map(([t, z]) => [t, z * k]), COL[n + 1] - 6, y2, { a: 'r', c: q.c });
    };
    pair(2, [[p.q, 14.5]], [[q.q, 14.5]]); pair(3, [[p.p, 14.5], [U(p), 10.4]], [[q.p, 14.5], [U(q), 10.4]]); pair(4, [[T(p), 14.5]], [[T(q), 14.5]]);
  });

  put(['Subtotal (RM)', 14.5], 578, 854, { a: 'r', b: true, c: K }); g.strokeRect(592, yy(20), 150, 31);
  // 金未定：照他们手写的写法。加起来的数写在货的下一行（上面画一条线），重量写在 Subtotal 左边，下面只写 916；Subtotal、Total 空着
  const S = o.any ? o.sub + (o.round || 0n) : null, end = v.tbd ? L.reduce((m, x, i) => x.length ? i + 1 : m, 0) : 0, low = v.tbd && end > 0 && end < 20;
  if (low && S !== null) { g.strokeStyle = INK; g.lineWidth = 1.8; ln(628, yy(end) + 1, 738, yy(end) + 1); g.strokeStyle = '#111'; g.lineWidth = 1.4; put([fmt(S).replace('−', '-'), 18], 734, yy(end) + 20, { a: 'r', max: 136 }); }
  if (v.tbd && o.W !== null) put([o.back && !o.retMiss ? `${fmt(o.gross)}gm - ${fmt(o.ret)}gm (退) = ${fmt(o.W)}gm` : fmt(o.W) + 'gm', 18], 118, 856, { max: 340 });
  if (S !== null && !low) put([fmt(S).replace('−', '-'), 18], 734, 856, { a: 'r', max: 136 });

  // 下面的金：升足、结价，纸上有 3 行；多过 3 行就排密一点
  const D = [];
  if (v.tbd) v.ups.forEach((u, i) => D.push([u.k || '916', v.ups.length > 1 && o.ups[i].w ? fmt(o.ups[i].w) + 'gm' : '', '', '', null]));
  else o.ups.forEach((u, i) => { if (u.w) D.push([v.ups[i].k || '916', fmt(u.w) + 'gm', u.pure !== null ? fmt(u.pure) + 'gm' : '', '', null]); });
  o.sets.forEach((s, i) => { if (s.w !== null || s.amt !== null) D.push([v.sets[i].k || '916', s.w !== null ? fmt(s.w) + 'gm' : '', '', s.rate !== null ? fmt(s.rate) : '', s.amt]); });
  const X = [65, 147, 305, 463, 592, 705, 742], G0 = 872, GH = 28, n = Math.max(3, D.length), h = 76.8 / n, z = Math.min(18, h * .7), gy = i => G0 + GH + h * i;
  ['Type of Gold', 'Weight (gm)', 'Pure Gold', 'Rate'].forEach((t, i) => put([t, 12.5], (X[i] + X[i + 1]) / 2, G0 + 18.5, { a: 'c', b: true, c: K }));
  ln(65, G0, 742, G0); for (let i = 0; i <= n; i++) ln(65, gy(i), 742, gy(i)); X.forEach((x, i) => ln(x, i === 5 ? gy(0) : G0, x, gy(n)));
  D.forEach((r, i) => {
    const y = gy(i) + h / 2 + z * .36;
    r.slice(0, 4).forEach((t, k) => put([t, z], (X[k] + X[k + 1]) / 2, y, { a: 'c', max: X[k + 1] - X[k] - 10 }));
    if (r[4] !== null) { put([rm(r[4]), z], 698, y, { a: 'r', max: 100 }); put([sen(r[4]), z], 723.5, y, { a: 'c' }); }
  });
  put(['Total (RM)', 13], 583, 993, { a: 'r', b: true, c: K }); g.strokeRect(592, gy(n), 150, 24); ln(705, gy(n), 705, gy(n) + 24);
  if (!v.tbd) put([rm(o.total).replace('−', '-'), 18], 698, 995, { a: 'r', max: 100 }); if (!v.tbd) put([sen(o.total), 18], 723.5, 995, { a: 'c' });
  if (v.by) { let z = 25; const f = () => { g.font = `italic bold ${z}px Arial, Helvetica, sans-serif`; return g.measureText(v.by).width; }; while (f() > 158 && z > 9) z--; g.fillStyle = '#1f4fc4'; g.textAlign = 'center'; g.fillText(v.by, 148, 1034); g.textAlign = 'left'; }
  ln(67, 1041, 230, 1041); put(['Issued By', 12.5], 148, 1057, { a: 'c', b: true, c: K });
  return c;
}

async function openSlip(sure) {
  o = compute(v);
  if (!o.has || o.need) return toast(o.need ? '还缺 Rate' : '还没有算好的数');
  if (held() && sure !== true) return menu(`还有 ${held()} 个问题，总数还不准`, [['先去解决', () => { close(); toIssue(); }], ['不管，先看单', () => { close(); openSlip(true); }, 1]]);
  if (!v.photo && !v.pd && !db.recs.some(r => r.id === v.id) && v.date !== today()) { v.date = today(); touch(); } // 还没存的单写今天；存过的写回当时那天
  if (!db.recs.some(r => r.id === v.id) || !v.by) { const n = slipWho(); if (n && n !== v.by) { v.by = n; touch(); } } // 谁做的单就签谁；存过的单不会换人
  if (!v.by) return askBy(() => openSlip(true)); // 第一次：先填签名，以后都记住
  const L = slipRows(); if (!L) return toast('货太多，一张单放不下');
  const im = new Image(); im.src = LOGO; try { await im.decode(); } catch (e) { /* 没有 logo 也照样画 */ }
  let cap = '';
  const paint = () => { // 画单；单号改了就重画
    const c = drawSlip(L, im); cap = slipCap();
    c.setAttribute('role', 'img'); c.setAttribute('aria-label', '单的样子'); $('#sv').replaceChildren(c);
    $('#scp').innerHTML = `<small>WhatsApp 照片下面写</small><b>${slipNo() ? esc(cap) : '先填单号才可以发'}</b>`; $('.slp').classList.toggle('non', !slipNo());
    slipBlob = new Promise(ok => c.toBlob(ok, 'image/jpeg', .92));
  };
  const send = save => async () => {
    if (!slipNo()) { toast('没有单号不可以发，先填单号'); return $('#sno').focus(); }
    const b = await slipBlob; if (!b) return toast('照片做不到，请再按一次'); // 还没画好就等它
    if (N && N.slip) N.slip(b, (cap || 'JM').replace(/[\\/:*?"<>|]/g, ' ').trim() + '.jpg', save, cap); else toast('这个版本还不能发照片');
  };
  if (kb) setPad(false);
  mode = null;
  $('#layer').innerHTML = `<div class="full slp" style="bottom:0;z-index:6"><div class="bar"><span>单的样子</span><button data-x="back">返回</button></div><div class="sv" id="sv"></div><div class="lab" id="svh">按一下单可以放大</div><div class="sbr"><button class="sby" data-x="by">签名：<b>${esc(v.by)}</b><u>改</u></button><button class="sby" data-x="nm">货名<u>改</u></button></div><div class="sn"><label for="sno">单号</label><input class="txt" id="sno" inputmode="numeric" maxlength="8" autocomplete="off" placeholder="填单号" value="${slipNo()}"><div id="scp"></div></div><div class="sb"><button class="btn ok" data-x="wa">发去 WhatsApp</button><button class="btn" data-x="save">存成照片</button></div></div>`;
  acts = { back: () => { slipBlob = null; close(); draw(); }, wa: send(false), save: send(true), by: () => askBy(() => openSlip(true)), nm: () => askNames(() => openSlip(true)) };
  $('#sno').oninput = e => { const s = e.target.value.replace(/\D/g, ''); if (s !== e.target.value) e.target.value = s; v.no = s; touch(); paint(); };
  $('#sno').onkeydown = e => { if (e.key === 'Enter') e.target.blur(); };
  $('#sv').onclick = e => { // 按哪里就放大哪里，再按一次变回整张
    const b = $('#sv'), c = e.target.closest('canvas'); if (!c) return;
    const r = c.getBoundingClientRect(), fx = (e.clientX - r.left) / r.width, fy = (e.clientY - r.top) / r.height, big = b.classList.toggle('big');
    $('#svh').textContent = big ? '再按一下变回整张' : '按一下单可以放大';
    if (big) { b.scrollLeft = fx * c.offsetWidth - b.clientWidth / 2; b.scrollTop = fy * c.offsetHeight - b.clientHeight / 2; }
  };
  paint();
}

/* 发 WhatsApp 时照片下面写的字：顾客名 单号，跟 INVOICE 群一样，例如 Abc Jewellery 1234 */
/* Issued By：第一次看单时填一次签名，这台手机以后都用它（sdby）；格子里先放账号的名字（sdn），可以改 */
const slipWho = () => (localStorage.getItem('sdby') || '').trim();
/* 改货名（Description）：AI 读错的、没有写的，都在这里打字 */
function askNames(next) {
  const L = v.rows.map((r, i) => [r, i]).filter(([r]) => r.q || r.p || r.t);
  $('#layer').innerHTML = `<div class="full" style="bottom:0;z-index:6"><div class="bar"><span>货名</span><button data-x="ok">好了</button></div><div class="scroll" style="padding:8px 14px 40px">${L.map(([r, i]) => `<label class="nmr"><small>${r.n || i + 1}.　${r.neg ? '退货 ' : ''}${esc(r.q)}${esc(r.u)}${r.p ? ' × ' + esc(r.p) : ''}${r.d0 && r.d0 !== r.d ? `　单上写：${esc(r.d0)}` : ''}</small><input class="txt" data-n="${i}" maxlength="60" autocomplete="off"${r.ph && !r.d && !r.neg ? ` placeholder="${bgName()}"` : ''} value="${esc(r.d || '')}"></label>`).join('')}</div></div>`;
  acts = { ok: () => { $('#layer').querySelectorAll('[data-n]').forEach(e => { const r = v.rows[e.dataset.n], s = e.value.replace(/\s+/g, ' ').trim(); if (s) r.d = s; else delete r.d; }); touch(); close(); next(); } };
}
function askBy(next) {
  sheet(`<h3>你的签名（Issued By）</h3><label class="lab" for="sbn">填一次就好，以后每张单都用这个</label><input class="txt" id="sbn" maxlength="40" autocomplete="off" value="${esc(slipWho() || (localStorage.getItem('sdn') || '').trim())}"><button class="btn ok" style="flex:none" data-x="ok">好</button>`, { ok: () => {
    const n = $('#sbn').value.trim(); if (!n) return toast('还没写签名');
    localStorage.setItem('sdby', n); v.by = n; touch(); close(); next();
  } });
}
const slipNo = () => (/\d+/.exec(v.no || '') || [''])[0];
function slipCap() {
  let s = (v.cust || '').trim();
  s = s.replace(/[\s,]*\bsdn\.?\s*bhd\b\.?/ig, '').replace(/^kedai\s+emas(\s*(&|dan|and)\s*permata)?\s+(?=\S)/i, '').trim() || s;
  if (!/[a-z]/.test(s)) s = s.replace(/[A-Z]+/g, w => w.length < 3 || !/[AEIOU]/.test(w) ? w : w[0] + w.slice(1).toLowerCase()); // 全部大写的改成 Abc Jewellery；JM、DJ 照旧
  return [s, slipNo()].filter(Boolean).join(' ');
}
